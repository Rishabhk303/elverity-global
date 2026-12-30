// Creates a dashboard user, or resets the password of an existing one.
//   docker compose exec app node scripts/create-admin.mjs --email you@company.com --name "Your Name" --role admin
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import pg from "pg";
import { hashPassword } from "./password.mjs";

const { values: a } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "reviewer" } } });
if (!a.email?.includes("@") || !a.name || !["admin", "reviewer"].includes(a.role)) {
  console.error('Usage: create-admin.mjs --email you@company.com --name "Your Name" --role admin|reviewer');
  process.exit(1);
}
const password = randomBytes(15).toString("base64url");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows } = await client.query(
  `INSERT INTO admin_users (email, name, role, password_hash) VALUES ($1,$2,$3,$4)
   ON CONFLICT (email) DO UPDATE SET name = $2, role = $3, password_hash = $4, is_active = true RETURNING id`,
  [a.email.toLowerCase(), a.name, a.role, hashPassword(password)],
);
await client.query("DELETE FROM admin_sessions WHERE user_id = $1", [rows[0].id]);
await client.end();
console.log(`\n${a.role} account ready: ${a.email.toLowerCase()}\nPassword (shown once, store it in a password manager): ${password}\n`);
