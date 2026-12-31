import "server-only";
import { createHash } from "node:crypto";
import { query } from "./db";

/** Fixed-window limiter in PostgreSQL. Returns true while the caller is within the limit. */
export async function withinLimit(scope: string, id: string, limit: number, minutes: number): Promise<boolean> {
  const key = `${scope}:${createHash("sha256").update(id).digest("hex").slice(0, 32)}`;
  const [row] = await query<{ count: number }>(
    `INSERT INTO rate_limits AS r (key, count, window_start) VALUES ($1, 1, now())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN r.window_start < now() - make_interval(mins => $2) THEN 1 ELSE r.count + 1 END,
       window_start = CASE WHEN r.window_start < now() - make_interval(mins => $2) THEN now() ELSE r.window_start END
     RETURNING count`,
    [key, minutes],
  );
  if (Math.random() < 0.02) await query("DELETE FROM rate_limits WHERE window_start < now() - interval '2 days'");
  return row.count <= limit;
}

type NetlifyGlobal = { Netlify?: { context?: { ip?: string } | null } };

/** The client address, or null when no trusted source supplies one (the header is forgeable otherwise). */
export function clientIp(headers: Headers): string | null {
  // On Netlify the platform reports the address itself, so forwarded headers aren't needed.
  const netlifyIp = (globalThis as NetlifyGlobal).Netlify?.context?.ip;
  if (netlifyIp) return netlifyIp;
  // Vercel overwrites x-forwarded-for, so visitors can't forge it there.
  if (process.env.TRUST_PROXY !== "true" && !process.env.VERCEL) return null;
  return headers.get("x-forwarded-for")?.split(",").pop()?.trim() || null;
}
