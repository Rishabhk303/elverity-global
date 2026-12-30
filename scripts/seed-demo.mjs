// Fictional demo data for local use. All records are marked is_demo.
//   node scripts/seed-demo.mjs            add demo data and two demo sign-ins
//   node scripts/seed-demo.mjs --remove   remove all of it
import { randomUUID } from "node:crypto";
import pg from "pg";
import { hashPassword } from "./password.mjs";

const site = process.env.SITE_URL ?? "";
const remove = process.argv.includes("--remove");
if (!remove && !/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(site)) {
  console.error("Refusing to add demo data: SITE_URL is not a local address.");
  process.exit(1);
}
const users = [["admin@demo.test", "Demo Admin", "admin"], ["reviewer@demo.test", "Demo Reviewer", "reviewer"]];
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query("BEGIN");
await c.query("DELETE FROM sample_requests WHERE is_demo");
await c.query("DELETE FROM enquiries WHERE is_demo");
if (remove) {
  await c.query("DELETE FROM admin_users WHERE email = ANY($1)", [users.map((u) => u[0])]);
  await c.query("COMMIT");
  await c.end();
  console.log("Demo data and demo sign-ins removed.");
  process.exit(0);
}
const password = process.env.DEMO_ADMIN_PASSWORD;
if (!password || password.length < 12) { console.error("Set DEMO_ADMIN_PASSWORD (12+ characters) in .env first."); process.exit(1); }
for (const [email, name, role] of users) await c.query("INSERT INTO admin_users (email,name,role,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO UPDATE SET password_hash=$4, role=$3, is_active=true", [email, name, role, hashPassword(password)]);

const P = { kraft: ["kraft-paper-bags", "Kraft Paper Bags", "paper-bags"], twist: ["twisted-handle-paper-bags", "Twisted Handle Paper Bags", "paper-bags"], printed: ["custom-printed-paper-bags", "Custom Printed Paper Bags", "paper-bags"], double: ["double-wall-paper-cups", "Double-Wall Paper Cups", "paper-cups"], ripple: ["ripple-wall-paper-cups", "Ripple-Wall Paper Cups", "paper-cups"], plate: ["thermoformed-plates", "Thermoformed Plates", "food-packaging"], foil: ["foil-containers", "Foil Containers", "aluminium-foil"] };
const demo = [
  ["Demo Harbour Foodservice", "harbour-demo.example", "United Kingdom", "Distributor", "Leeds", "West Yorkshire", "pending_verification", 1, { ripple: 20, foil: 15, kraft: 10 }, []],
  ["Demo Nordlicht Verpackung", "nordlicht-demo.example", "Germany", "Packaging distributor", "Hamburg", "Hamburg", "under_review", 3, { twist: 20, printed: 20 }, []],
  ["Demo Maple Street Cafés", "gmail.com", "Canada", "Restaurant or food-service business", "Toronto", "Ontario", "pending_verification", 2, { double: 25, ripple: 25 }, ["free_email"]],
  ["Demo Gulf Table Supplies", "gulftable-demo.example", "United Arab Emirates", "Importer", "Dubai", "Dubai", "approved", 6, { foil: 20, plate: 20 }, []],
  ["Demo Southern Cross Retail", "southerncross-demo.example", "Australia", "Retail chain", "Melbourne", "Victoria", "dispatched", 12, { twist: 15, kraft: 15, printed: 10 }, []],
  ["Demo Albion Catering", "albion-demo.example", "United Kingdom", "Wholesaler", "Bristol", "Bristol", "delivered", 25, { ripple: 30, plate: 10 }, []],
];
for (const [i, [company, domain, country, type, city, region, status, days, items, flags]] of demo.entries()) {
  const held = ["approved", "dispatched", "delivered"].includes(status), sent = ["dispatched", "delivered"].includes(status);
  const slug = company.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/\W+/g, "-");
  const email = `${domain === "gmail.com" ? slug : "buyer"}@${domain}`, web = domain === "gmail.com" ? "maplestreet-demo.example" : domain;
  const key = slug.replaceAll("-", " ");
  const { rows } = await c.query(
    `INSERT INTO sample_requests (submission_key, reference, status, company_name, company_key, email, email_domain, website, website_domain, country, business_type, contact_name, designation, address, city, region, postal_code, delivery_country, phone, purposes, requirements, total_quantity, flags, checks, courier, tracking_number, is_demo, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'Demo Contact','Procurement Manager','1 Example Business Park',$12,$13,'00000',$10,'+000 0000 0000',$14,'Fictional demo record.',$15,$16,$17,$18,$19,true, now() - make_interval(days => $20)) RETURNING id`,
    [randomUUID(), `DEMO-${i + 1}`, status, company, key, email, domain, `https://${web}/`, web, country, type, city, region, ["Product evaluation", "Bulk procurement"], Object.values(items).reduce((a, b) => a + b, 0), flags, held ? ["company", "website", "address"] : [], sent ? "Demo Courier" : "", sent ? `DEMO${1000 + i}` : "", days]);
  const id = rows[0].id;
  for (const [n, [k, q]] of Object.entries(items).entries()) await c.query("INSERT INTO sample_request_items VALUES ($1,$2,$3,$4,$5,$6)", [id, n + 1, ...P[k], q]);
  await c.query("INSERT INTO request_events (request_id, type, body) VALUES ($1,'submitted','Fictional demo record created by the seed script')", [id]);
  if (held) for (const k of [`email:${email}`, `domain:${domain}`, `name:${key}|${country}`]) await c.query("INSERT INTO approved_business_keys VALUES ($1,$2)", [k, id]);
}
await c.query("INSERT INTO enquiries (submission_key,name,company,email,country,subject,message,product_slug,is_demo) VALUES ($1,'Demo Buyer','Demo Riverside Wholesale','buyer@riverside-demo.example','Netherlands','Bulk quote','Fictional demo enquiry: please share size options and minimum quantities for flat handle bags.','flat-handle-paper-bags',true)", [randomUUID()]);
await c.query("COMMIT");
await c.end();
console.log(`Demo data added. Sign in at ${site}/admin as admin@demo.test or reviewer@demo.test with DEMO_ADMIN_PASSWORD from .env.`);
