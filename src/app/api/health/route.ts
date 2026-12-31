import { isDemo } from "@/config/site";
import { query } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  if (isDemo) return Response.json({ ok: true, demo: true });
  try { await query("SELECT 1"); return Response.json({ ok: true }); } catch { return Response.json({ ok: false }, { status: 503 }); }
}
