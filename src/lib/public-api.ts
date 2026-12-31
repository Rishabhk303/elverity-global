import "server-only";
import type { z } from "zod";
import { isDemo, siteUrl } from "@/config/site";
import { clientIp, withinLimit } from "./rate-limit";
import { fieldErrors } from "./schemas";

const fail = (status: number, message: string, errors?: Record<string, string>) => Response.json({ ok: false, message, errors }, { status });
const MAX_BODY = 32_000;

/** Shared gate for public forms: origin, size, honeypot, rate limit, validation. */
export async function handleForm<S extends z.ZodType<{ email: string; nickname?: string }>>(
  req: Request, scope: string, schema: S, save: (data: z.output<S>) => Promise<void>,
): Promise<Response> {
  if (isDemo) return fail(503, "This is a demo. Nothing was sent or saved.");
  try {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (origin && origin !== siteUrl() && URL.parse(origin)?.host !== host) return fail(403, "This request came from another website.");
    if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415, "Unsupported content type.");
    const raw = await req.text();
    if (raw.length > MAX_BODY) return fail(413, "The form contains too much text.");
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return fail(400, "The form could not be read."); }

    const ip = clientIp(req.headers);
    if (!(await withinLimit(`${scope}:ip`, ip ?? "all", ip ? 20 : 300, 60))) return fail(429, "Too many submissions. Please try again in an hour.");

    const parsed = schema.safeParse(body);
    if (!parsed.success) return fail(422, "Some details need attention.", fieldErrors(parsed.error));
    if (parsed.data.nickname) return Response.json({ ok: true }); // honeypot: hidden from people, filled by bots
    if (!(await withinLimit(`${scope}:email`, parsed.data.email, 5, 24 * 60))) return fail(429, "We have already received several submissions from this email address. Our team will be in touch.");

    await save(parsed.data);
    return Response.json({ ok: true });
  } catch (e) {
    console.error(`${scope} submission failed:`, e instanceof Error ? e.message : e);
    return fail(500, "Something went wrong on our side and your details were not saved. Please try again.");
  }
}
