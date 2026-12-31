"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isDemo } from "@/config/site";
import { requireUser, signIn, signOut } from "@/lib/auth";
import { query } from "@/lib/db";
import { clientIp, withinLimit } from "@/lib/rate-limit";
import { addNote, changeStatus, emailBuyer, RuleError, saveChecks, saveShipping } from "@/lib/samples";
import { allChecks, type Status, statuses, statusLabels } from "@/lib/status";

export type Result = { ok?: string; error?: string } | null;
const s = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);

/** Runs an admin change, returning rule problems as messages and hiding unexpected ones. */
async function run(id: string, fn: () => Promise<string>): Promise<Result> {
  try {
    const ok = await fn();
    revalidatePath(`/admin/requests/${id}`);
    return { ok };
  } catch (e) {
    if (e instanceof RuleError) return { error: e.message };
    console.error("Admin action failed:", e);
    return { error: "That didn't save. Please try again." };
  }
}

export async function loginAction(_: Result, f: FormData): Promise<Result> {
  if (isDemo) return { error: "The dashboard is off in the demo." };
  const email = s(f, "email", 200).toLowerCase();
  const password = String(f.get("password") ?? "").slice(0, 200);
  const ip = clientIp(await headers());
  if (!(await withinLimit("login:email", email, 10, 15)) || !(await withinLimit("login:ip", ip ?? "all", ip ? 30 : 200, 15))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  if (!email || !password || !(await signIn(email, password))) return { error: "That email and password don't match an active account." };
  redirect("/admin");
}
export async function logoutAction() {
  await signOut();
  redirect("/admin/login");
}

export async function statusAction(id: string, _: Result, f: FormData): Promise<Result> {
  const user = await requireUser();
  return run(id, async () => {
    const to = s(f, "to") as Status;
    if (!statuses.includes(to)) throw new RuleError("Choose a status.");
    const from = await changeStatus(user, id, to);
    // Only a real dispatch emails the buyer, not a correction from Delivered.
    if (to !== "dispatched" || from !== "preparing") return `Status changed to ${statusLabels[to]}.`;
    const { outcome } = await emailBuyer(user, id, "dispatch");
    return `Marked as dispatched. Tracking email ${outcome}.`;
  });
}
export async function checksAction(id: string, _: Result, f: FormData): Promise<Result> {
  const user = await requireUser();
  return run(id, async () => { await saveChecks(user, id, allChecks.filter((c) => f.get(c) === "on")); return "Checks saved."; });
}
export async function noteAction(id: string, _: Result, f: FormData): Promise<Result> {
  const user = await requireUser();
  return run(id, async () => {
    const body = s(f, "note", 4000);
    if (!body) throw new RuleError("Write a note first.");
    await addNote(user, id, body);
    return "Note added.";
  });
}
export async function shippingAction(id: string, _: Result, f: FormData): Promise<Result> {
  const user = await requireUser("admin");
  return run(id, async () => {
    const trackingUrl = s(f, "trackingUrl");
    if (trackingUrl && !z.url({ protocol: /^https?$/ }).safeParse(trackingUrl).success) throw new RuleError("The tracking link must be a full web address starting with https://.");
    await saveShipping(user, id, { courier: s(f, "courier", 120), trackingNumber: s(f, "trackingNumber", 120), trackingUrl, notes: s(f, "notes", 2000) });
    return "Shipping details saved.";
  });
}
export async function emailAction(id: string, _: Result, f: FormData): Promise<Result> {
  const user = await requireUser("admin");
  return run(id, async () => {
    const kind = s(f, "kind");
    if (kind !== "approval" && kind !== "dispatch") throw new RuleError("Unknown email.");
    const { result, outcome } = await emailBuyer(user, id, kind);
    if (result === "failed") throw new RuleError(`Email ${outcome}.`);
    return `Email ${outcome}.`;
  });
}
export async function enquiryAction(f: FormData) {
  await requireUser();
  const id = z.uuid().safeParse(f.get("id"));
  if (!id.success) return;
  await query("UPDATE enquiries SET handled = NOT handled WHERE id = $1", [id.data]);
  revalidatePath("/admin/enquiries");
}
