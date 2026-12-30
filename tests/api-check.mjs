// Live API checks. Run against a LOCAL stack only: it creates records whose company name starts with "API Check".
//   docker compose exec -T app node - < tests/api-check.mjs
import pg from "pg";
import { randomUUID as id } from "node:crypto";
const base = "http://127.0.0.1:3000";
if (!/localhost|127\.0\.0\.1/.test(process.env.SITE_URL ?? "")) throw new Error("Local use only");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
let failed = 0; const check = (n, c, x = "") => { console.log(c ? "PASS" : "FAIL", n, c ? "" : x); if (!c) failed++; };
const clean = async () => { await db.query("DELETE FROM sample_requests WHERE company_name LIKE 'API Check%'"); await db.query("DELETE FROM enquiries WHERE company LIKE 'API Check%'"); await db.query("DELETE FROM email_log WHERE body LIKE '%API Check%'"); await db.query("DELETE FROM rate_limits"); };
await clean();
const post = async (p, b, h = {}) => { const r = await fetch(base + p, { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: typeof b === "string" ? b : JSON.stringify(b) }); return { s: r.status, b: await r.json().catch(() => ({})) }; };
const req = (o = {}) => ({ submissionKey: id(), companyName: "API Check Ltd", email: "buyer@api-check.example", website: "www.api-check.example", country: "France", businessType: "Importer", items: [{ slug: "kraft-paper-bags", quantity: 20 }, { slug: "foil-containers", quantity: 30 }], contactName: "Test Person", designation: "Buyer", address: "1 Test Street", city: "Paris", region: "IDF", postalCode: "75001", deliveryCountry: "France", phone: "+33 1 23 45 67 89", purposes: ["Bulk procurement"], requirements: "", confirmBusiness: true, confirmTerms: true, ...o });
const S = "/api/sample-requests";
const count = async () => (await db.query("SELECT count(*)::int n FROM sample_requests WHERE company_name LIKE 'API Check%'")).rows[0].n;
const latest = async (e) => (await db.query("SELECT * FROM sample_requests WHERE email=$1 ORDER BY created_at DESC LIMIT 1", [e])).rows[0];

const first = req(); let r = await post(S, first); check("valid request accepted", r.s === 200, JSON.stringify(r));
let row = await latest(first.email); check("starts as pending verification", row?.status === "pending_verification"); check("50 pieces stored", row?.total_quantity === 50);
await Promise.all([post(S, first), post(S, first)]); check("resubmitting the same form stores nothing new", (await count()) === 1);
r = await post(S, req({ items: [{ slug: "kraft-paper-bags", quantity: 51 }] })); check("51 of one product refused", r.s === 422);
r = await post(S, req({ items: [{ slug: "kraft-paper-bags", quantity: 26 }, { slug: "foil-containers", quantity: 25 }] })); check("51 in total refused", r.s === 422 && /50/.test(r.b.errors.items));
r = await post(S, req({ items: ["kraft-paper-bags", "foil-containers", "sos-paper-bags", "thermoformed-plates"].map((slug) => ({ slug, quantity: 1 })) })); check("four products refused", r.s === 422);
r = await post(S, req({ confirmTerms: false })); check("missing consent refused", r.s === 422);
r = await post(S, req({ status: "approved", companyName: "API Check Sneaky", email: "x@sneaky-check.example", website: "sneaky-check.example" })); check("client can't set its own status", (await latest("x@sneaky-check.example"))?.status === "pending_verification");
r = await post(S, req({ email: "apicheck@gmail.com" })); row = await latest("apicheck@gmail.com"); check("free email accepted and flagged", r.s === 200 && row.flags.includes("free_email")); check("duplicate flagged", row.flags.includes("possible_duplicate")); check("duplicate not revealed publicly", !JSON.stringify(r.b).includes("duplicate"));
const n = await count(); r = await post(S, req({ nickname: "bot", email: "bot@bot-check.example" })); check("honeypot stores nothing", r.s === 200 && (await count()) === n);
r = await post(S, req(), { Origin: "https://evil.example" }); check("other origins refused", r.s === 403);
r = await post(S, "{bad"); check("malformed JSON handled", r.s === 400);
r = await post(S, JSON.stringify({ a: "x".repeat(40000) })); check("oversized body refused", r.s === 413);
r = await post(S, req({ companyName: "API Check'); DROP TABLE enquiries;--", email: "sql@sql-check.example", website: "sql-check.example" })); check("SQL text stored as plain text", r.s === 200 && (await db.query("SELECT 1 FROM enquiries LIMIT 0")).rowCount === 0);
let last; for (let i = 0; i < 6; i++) last = await post(S, req({ email: "many@many-check.example" })); check("per-email limit applies", last.s === 429);
r = await post("/api/enquiries", { submissionKey: id(), name: "Test Person", company: "API Check Ltd", email: "buyer@api-check.example", country: "France", subject: "Bulk quote", message: "Please send size options.", productSlug: "kraft-paper-bags" }); check("enquiry accepted", r.s === 200, JSON.stringify(r));
await new Promise((ok) => setTimeout(ok, 1500));
const mail = (await db.query("SELECT kind, subject, status FROM email_log WHERE body LIKE '%API Check%'")).rows;
check("buyer acknowledgement recorded", mail.some((m) => m.kind === "acknowledgement" && m.subject === "We have received your packaging sample request.")); check("internal alert recorded", mail.some((m) => m.subject === "New B2B Sample Request – API Check Ltd")); check("enquiry alert recorded", mail.some((m) => m.kind === "enquiry"));
const refuse = async (name, sql) => { try { await db.query(sql, [(await latest(first.email)).id]); check(name, false); } catch (e) { check(name, e.code === "23514", e.message); } };
await refuse("database refuses approval without checks", "UPDATE sample_requests SET status='approved' WHERE id=$1");
await refuse("database refuses dispatch without tracking", "UPDATE sample_requests SET status='dispatched', checks='{company,website,address}' WHERE id=$1");
await refuse("database refuses a fourth product", "INSERT INTO sample_request_items VALUES ($1,4,'x','x','x',1)");
for (const p of ["/admin", "/admin/enquiries", `/admin/requests/${(await latest(first.email)).id}`]) { const a = await fetch(base + p, { redirect: "manual" }); const t = await a.text(); check(`${p.slice(0, 24)} needs sign-in`, (a.status === 307 || a.status === 303) && !t.includes("API Check"), String(a.status)); }
const h = (await fetch(base + "/")).headers; check("security headers present", !!h.get("content-security-policy") && h.get("x-frame-options") === "DENY" && !h.get("x-powered-by"));
for (const p of ["/", "/products", "/free-samples", "/our-approach", "/about", "/contact", "/privacy", "/terms", "/sample-terms", "/robots.txt", "/sitemap.xml", "/admin/login"]) check(`${p} loads`, (await fetch(base + p)).status === 200);
const map = [...(await (await fetch(base + "/sitemap.xml")).text()).matchAll(/<loc>https?:\/\/[^/<]+([^<]*)/g)].map((m) => m[1] || "/"); const bad = (await Promise.all(map.map(async (p) => [p, (await fetch(base + p)).status]))).filter((x) => x[1] !== 200); check(`all ${map.length} sitemap URLs load`, !bad.length, JSON.stringify(bad));
for (const p of ["/products/agricultural-products", "/products/nope", "/products/paper-cups/kraft-paper-bags", "/nope"]) check(`${p} is a 404`, (await fetch(base + p)).status === 404);
await clean(); await db.end(); console.log(failed ? `${failed} FAILED` : "ALL PASSED"); process.exit(failed ? 1 : 0);
