import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { isDemo, siteUrl } from "@/config/site";
import { query } from "./db";
import { burnPasswordCheck, verifyPassword } from "./password";
import type { Role } from "./status";

const COOKIE = "elverity_admin";
const HOURS = 12;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
export type User = { id: string; email: string; name: string; role: Role };

export async function signIn(email: string, password: string): Promise<boolean> {
  const [u] = await query<{ id: string; password_hash: string }>("SELECT id, password_hash FROM admin_users WHERE email = $1 AND is_active", [email.toLowerCase()]);
  if (!u) {
    await burnPasswordCheck(password);
    return false;
  }
  if (!(await verifyPassword(password, u.password_hash))) return false;
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM admin_sessions WHERE expires_at < now()");
  await query("INSERT INTO admin_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(hours => $3))", [hash(token), u.id, HOURS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: siteUrl().startsWith("https://"), path: "/admin", maxAge: HOURS * 3600 });
  return true;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query("DELETE FROM admin_sessions WHERE token_hash = $1", [hash(token)]);
  jar.delete({ name: COOKIE, path: "/admin" });
}

export const currentUser = cache(async (): Promise<User | null> => {
  if (isDemo) notFound(); // the dashboard is off
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await query<User>(
    "SELECT u.id, u.email, u.name, u.role FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now() AND u.is_active",
    [hash(token)],
  );
  return u ?? null;
});

/** Call at the top of EVERY admin page and server action; layouts alone don't protect data. */
export async function requireUser(role?: Role): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/admin/login");
  if (role === "admin" && u.role !== "admin") throw new Error("This action needs an admin account.");
  return u;
}
