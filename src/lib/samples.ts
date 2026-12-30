import "server-only";
import { randomInt } from "node:crypto";
import type { PoolClient } from "pg";
import { getProduct } from "@/data/catalogue";
import { businessKeys, companyKey, normaliseWebsite, reviewFlags } from "./business";
import { query, transaction } from "./db";
import { sendMail, templates } from "./email";
import type { SampleRequestInput } from "./schemas";
import { allChecks, allowedTransitions, type Check, holdsBox, type Status, statusLabels } from "./status";
import type { User } from "./auth";

export type Item = { product_slug: string; product_name: string; category: string; quantity: number };
export type RequestRow = {
  id: string; reference: string; status: Status; company_name: string; company_key: string; email: string; email_domain: string;
  website: string; website_domain: string; country: string; business_type: string; contact_name: string; designation: string;
  address: string; city: string; region: string; postal_code: string; delivery_country: string; phone: string; purposes: string[];
  requirements: string; total_quantity: number; flags: string[]; checks: Check[]; courier: string; tracking_number: string;
  tracking_url: string; shipping_notes: string; is_demo: boolean; created_at: Date; updated_at: Date; items: Item[];
};

/** An expected problem whose message is safe to show to the admin. */
export class RuleError extends Error {}

const SELECT = `SELECT r.*, (SELECT json_agg(json_build_object('product_slug', i.product_slug, 'product_name', i.product_name, 'category', i.category, 'quantity', i.quantity) ORDER BY i.position)
  FROM sample_request_items i WHERE i.request_id = r.id) AS items FROM sample_requests r`;
const isUuid = (s: string) => /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s);

export async function getRequest(id: string): Promise<RequestRow | null> {
  if (!isUuid(id)) return null;
  return (await query<RequestRow>(`${SELECT} WHERE r.id = $1`, [id]))[0] ?? null;
}

const reference = () => `ELV-${Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[randomInt(31)]).join("")}`;
const event = (c: PoolClient, id: string, actor: string | null, type: string, body: string) =>
  c.query("INSERT INTO request_events (request_id, actor_id, type, body) VALUES ($1,$2,$3,$4)", [id, actor, type, body]);

/** Stores a request as Pending Verification. Returns null when this exact submission was already saved. */
export async function createRequest(d: SampleRequestInput): Promise<string | null> {
  const web = normaliseWebsite(d.website)!;
  const who = { company_key: companyKey(d.companyName), country: d.country, email: d.email, email_domain: d.email.split("@")[1], website_domain: web.domain };
  const total = d.items.reduce((n, i) => n + i.quantity, 0);
  return transaction(async (c) => {
    const flags = reviewFlags({ ...who, delivery_country: d.deliveryCountry });
    if ((await findMatches(who, null, c)).length) flags.push("possible_duplicate");
    const { rows } = await c.query<{ id: string }>(
      `INSERT INTO sample_requests (submission_key, reference, company_name, company_key, email, email_domain, website, website_domain, country, business_type,
         contact_name, designation, address, city, region, postal_code, delivery_country, phone, purposes, requirements, total_quantity, flags)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22) ON CONFLICT (submission_key) DO NOTHING RETURNING id`,
      [d.submissionKey, reference(), d.companyName, who.company_key, d.email, who.email_domain, web.url, web.domain, d.country, d.businessType, d.contactName, d.designation,
        d.address, d.city, d.region, d.postalCode, d.deliveryCountry, d.phone, d.purposes, d.requirements, total, flags],
    );
    if (!rows[0]) return null;
    const id = rows[0].id;
    for (const [n, i] of d.items.entries()) {
      const p = getProduct(i.slug)!;
      await c.query("INSERT INTO sample_request_items VALUES ($1,$2,$3,$4,$5,$6)", [id, n + 1, p.slug, p.name, p.category, i.quantity]);
    }
    await event(c, id, null, "submitted", "Request submitted on the website");
    return id;
  });
}

export async function notifySubmission(id: string) {
  const r = await getRequest(id);
  if (r) await Promise.all([sendMail(templates.acknowledgement(r)), sendMail(templates.internal(r))]);
}

type Identity = Pick<RequestRow, "company_key" | "country" | "email" | "email_domain" | "website_domain">;
export type Match = Pick<RequestRow, "id" | "reference" | "company_name" | "email" | "status" | "created_at">;

/** Other requests that look like the same business. */
export async function findMatches(b: Identity, excludeId: string | null, c?: PoolClient): Promise<Match[]> {
  const domains = businessKeys(b).filter((k) => k.startsWith("domain:")).map((k) => k.slice(7));
  const sql = `SELECT id, reference, company_name, email, status, created_at FROM sample_requests
    WHERE ($1::uuid IS NULL OR id <> $1) AND (email = $2 OR (company_key = $3 AND country = $4) OR website_domain = ANY($5) OR email_domain = ANY($5))
    ORDER BY created_at DESC LIMIT 10`;
  const params = [excludeId, b.email, b.company_key, b.country, domains];
  return c ? (await c.query<Match>(sql, params)).rows : query<Match>(sql, params);
}

async function lock(c: PoolClient, id: string): Promise<RequestRow> {
  if (!isUuid(id)) throw new RuleError("Request not found.");
  const { rows } = await c.query<RequestRow>("SELECT * FROM sample_requests WHERE id = $1 FOR UPDATE", [id]);
  if (!rows[0]) throw new RuleError("Request not found.");
  return rows[0];
}

/** Applies a status change and returns the status the request had before. */
export async function changeStatus(user: User, id: string, to: Status): Promise<Status> {
  return transaction(async (c) => {
    const r = await lock(c, id);
    if (!allowedTransitions(r.status, user.role).includes(to)) throw new RuleError(`You can't move this request from ${statusLabels[r.status]} to ${statusLabels[to] ?? "that status"}.`);
    const holds = holdsBox.includes(to);
    if (holds && !allChecks.every((k) => r.checks.includes(k))) throw new RuleError("Complete and save all three verification checks before approving.");
    if ((to === "dispatched" || to === "delivered") && !(r.courier && r.tracking_number)) throw new RuleError("Save the courier and tracking number before marking this as dispatched.");
    if (holds && !holdsBox.includes(r.status)) {
      for (const key of businessKeys(r)) {
        const { rowCount } = await c.query("INSERT INTO approved_business_keys (key, request_id) VALUES ($1,$2) ON CONFLICT (key) DO NOTHING", [key, id]);
        if (!rowCount) {
          const { rows } = await c.query<{ reference: string }>("SELECT r.reference FROM approved_business_keys k JOIN sample_requests r ON r.id = k.request_id WHERE k.key = $1", [key]);
          throw new RuleError(`This business already has an approved sample box (${rows[0]?.reference ?? "another request"}). The programme allows one per business.`);
        }
      }
    }
    if (!holds) await c.query("DELETE FROM approved_business_keys WHERE request_id = $1", [id]);
    await c.query("UPDATE sample_requests SET status = $2, updated_at = now() WHERE id = $1", [id, to]);
    await event(c, id, user.id, "status", `${statusLabels[r.status]} → ${statusLabels[to]}`);
    return r.status;
  });
}

export async function saveChecks(user: User, id: string, checks: Check[]) {
  await transaction(async (c) => {
    const r = await lock(c, id);
    if (holdsBox.includes(r.status)) throw new RuleError("Checks are locked once a request is approved.");
    await c.query("UPDATE sample_requests SET checks = $2, updated_at = now() WHERE id = $1", [id, checks]);
    await event(c, id, user.id, "checks", checks.length ? `Verified: ${checks.join(", ")}` : "Verification checks cleared");
  });
}

export async function addNote(user: User, id: string, body: string) {
  await transaction(async (c) => {
    await lock(c, id);
    await event(c, id, user.id, "note", body);
  });
}

export async function saveShipping(user: User, id: string, s: { courier: string; trackingNumber: string; trackingUrl: string; notes: string }) {
  await transaction(async (c) => {
    const r = await lock(c, id);
    if (!holdsBox.includes(r.status)) throw new RuleError("Approve the request before adding shipping details.");
    if (["dispatched", "delivered"].includes(r.status) && !(s.courier && s.trackingNumber)) throw new RuleError("A dispatched box needs a courier and tracking number.");
    await c.query("UPDATE sample_requests SET courier=$2, tracking_number=$3, tracking_url=$4, shipping_notes=$5, updated_at=now() WHERE id=$1", [id, s.courier, s.trackingNumber, s.trackingUrl, s.notes]);
    await event(c, id, user.id, "shipping", s.trackingNumber ? `${s.courier} · ${s.trackingNumber}` : "Shipping details updated");
  });
}

export async function emailBuyer(user: User, id: string, kind: "approval" | "dispatch") {
  const r = await getRequest(id);
  if (!r) throw new RuleError("Request not found.");
  if (kind === "approval" && !["approved", "preparing"].includes(r.status)) throw new RuleError("The approval email can be sent once the request is approved.");
  if (kind === "dispatch" && r.status !== "dispatched") throw new RuleError("The tracking email can be sent once the box is dispatched.");
  const result = await sendMail(templates[kind](r));
  const outcome = { sent: `sent to ${r.email}`, recorded: "recorded but not sent, because SMTP isn't configured", failed: "failed to send; see the email log below" }[result];
  await query("INSERT INTO request_events (request_id, actor_id, type, body) VALUES ($1,$2,'email',$3)", [id, user.id, `${kind === "approval" ? "Approval" : "Tracking"} email ${outcome}`]);
  return { result, outcome };
}

export type Filters = { q?: string; status?: string; country?: string; page?: number };
export const PAGE_SIZE = 20;
export async function listRequests(f: Filters) {
  const where: string[] = []; const params: unknown[] = [];
  if (f.q) { params.push(`%${f.q.replace(/[\\%_]/g, "\\$&")}%`); where.push(`(r.company_name ILIKE $${params.length} OR r.email ILIKE $${params.length} OR r.reference ILIKE $${params.length})`); }
  if (f.status) { params.push(f.status); where.push(`r.status = $${params.length}`); }
  if (f.country) { params.push(f.country); where.push(`r.country = $${params.length}`); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [{ n }] = await query<{ n: number }>(`SELECT count(*)::int n FROM sample_requests r ${w}`, params);
  const rows = await query<RequestRow>(`${SELECT} ${w} ORDER BY r.created_at DESC, r.id LIMIT ${PAGE_SIZE} OFFSET ${(Math.max(1, f.page ?? 1) - 1) * PAGE_SIZE}`, params);
  return { total: n, rows };
}

export async function dashboardStats() {
  const [[t], byCountry, byProduct] = await Promise.all([
    query<{ total: number; pending: number; approved: number; dispatched: number; delivered: number; demo: number }>(
      `SELECT count(*)::int total, count(*) FILTER (WHERE status = 'pending_verification')::int pending, count(*) FILTER (WHERE status IN ('approved','preparing'))::int approved,
         count(*) FILTER (WHERE status = 'dispatched')::int dispatched, count(*) FILTER (WHERE status = 'delivered')::int delivered, count(*) FILTER (WHERE is_demo)::int demo FROM sample_requests`),
    query<{ label: string; n: number }>("SELECT country label, count(*)::int n FROM sample_requests GROUP BY 1 ORDER BY 2 DESC, 1"),
    query<{ label: string; n: number }>("SELECT product_name label, count(*)::int n FROM sample_request_items GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 6"),
  ]);
  return { ...t, byCountry, byProduct };
}
