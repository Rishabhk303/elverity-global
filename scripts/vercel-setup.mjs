// Runs before each Vercel build. For the live site it creates or updates the tables, and creates the first
// admin from SETUP_ADMIN_EMAIL and SETUP_ADMIN_PASSWORD. It never changes an account that already exists.
import pg from "pg";
import { hashPassword } from "./password.mjs";

const { VERCEL_ENV, NEXT_PUBLIC_DEMO_MODE, SETUP_ADMIN_EMAIL: email, SETUP_ADMIN_PASSWORD: password } = process.env;
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (VERCEL_ENV !== "production") console.log("Not the live site: database setup skipped.");
else if (!url && NEXT_PUBLIC_DEMO_MODE === "true") console.log("Demo without a database: database setup skipped.");
else if (!url) throw new Error("DATABASE_URL is missing. Connect a database, or set NEXT_PUBLIC_DEMO_MODE=true.");
else {
  await import("./migrate.mjs");
  const db = new pg.Client({ connectionString: url });
  await db.connect();
  try {
    const { rows } = await db.query("SELECT 1 FROM admin_users WHERE role = 'admin' LIMIT 1");
    if (rows.length) console.log("An admin account already exists: left unchanged.");
    else if (!email && !password) console.log("No admin account yet. Set SETUP_ADMIN_EMAIL and SETUP_ADMIN_PASSWORD, then redeploy.");
    else {
      if (!email?.includes("@")) throw new Error("SETUP_ADMIN_EMAIL is not an email address.");
      if (!password || password.length < 12) throw new Error("SETUP_ADMIN_PASSWORD needs at least 12 characters.");
      if (password.length > 200) throw new Error("SETUP_ADMIN_PASSWORD can have at most 200 characters.");
      await db.query("INSERT INTO admin_users (email, name, role, password_hash) VALUES ($1, 'Admin', 'admin', $2)", [email.trim().toLowerCase(), hashPassword(password)]);
      console.log("First admin account created. You can now delete the two SETUP_ variables.");
    }
  } finally {
    await db.end();
  }
}
