import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { existsSync } from "node:fs";
import { baseDomain, businessKeys, companyKey, isFreeEmail, normaliseWebsite, reviewFlags } from "@/lib/business";
import { businessStep, deliveryStep, enquiryFields, productStep } from "@/lib/schemas";
import { allowedTransitions } from "@/lib/status";
import { toDraftOrderInput } from "@/lib/shopify";
import { hashPassword } from "../scripts/password.mjs";
import { verifyPassword } from "@/lib/password";
import { siteUrl } from "@/config/site";
import { clientIp } from "@/lib/rate-limit";
import { categories, products, productImage } from "@/data/catalogue";

const items = (...q: [string, number][]) => ({ items: q.map(([slug, quantity]) => ({ slug, quantity })) });
const ok = (x: unknown) => productStep.safeParse(x).success;

describe("sample limits", () => {
  it("accepts 3 products totalling exactly 50", () => expect(ok(items(["kraft-paper-bags", 20], ["foil-containers", 20], ["sos-paper-bags", 10]))).toBe(true));
  it("rejects 51 pieces", () => expect(ok(items(["kraft-paper-bags", 26], ["foil-containers", 25]))).toBe(false));
  it("rejects 4 products", () => expect(ok(items(["kraft-paper-bags", 1], ["foil-containers", 1], ["sos-paper-bags", 1], ["thermoformed-plates", 1]))).toBe(false));
  it("rejects an empty box, zero, negative, fractional, repeated and unknown items", () => {
    for (const bad of [items(), items(["kraft-paper-bags", 0]), items(["kraft-paper-bags", -5]), items(["kraft-paper-bags", 1.5]), items(["kraft-paper-bags", 5], ["kraft-paper-bags", 5]), items(["gold-bars", 5])]) expect(ok(bad)).toBe(false);
  });
});

describe("business details", () => {
  const b = { companyName: "Acme Ltd", email: "Buyer@Acme.co.uk", website: "acme.co.uk", country: "United Kingdom", businessType: "Importer" };
  it("normalises email", () => expect(businessStep.parse(b).email).toBe("buyer@acme.co.uk"));
  it("accepts free email for manual review", () => expect(businessStep.safeParse({ ...b, email: "acme@gmail.com" }).success).toBe(true));
  it("rejects bad email, website, country and control characters", () => {
    for (const x of [{ email: "nope" }, { website: "javascript:alert(1)" }, { website: "localhost" }, { country: "Atlantis" }, { companyName: "A\r\nBcc: x@y.z" }]) expect(businessStep.safeParse({ ...b, ...x }).success).toBe(false);
  });
  it("needs a phone country code", () => {
    expect(deliveryStep.shape.phone.safeParse("020 7946 0000").success).toBe(false);
    expect(deliveryStep.shape.phone.safeParse("+44 20 7946 0000").success).toBe(true);
  });
  it("validates enquiries", () => expect(enquiryFields.safeParse({ name: "Al", company: "Acme", email: "a@acme.com", country: "France", subject: "Bulk quote", message: "short", productSlug: "" }).success).toBe(false));
});

describe("identity", () => {
  it("spots free providers", () => { for (const d of ["gmail.com", "yahoo.co.uk", "outlook.com", "hotmail.fr"]) expect(isFreeEmail(d)).toBe(true); expect(isFreeEmail("acme.com")).toBe(false); });
  it("reduces hosts to a base domain", () => { expect(baseDomain("shop.acme.co.uk")).toBe("acme.co.uk"); expect(baseDomain("www.acme.com")).toBe("acme.com"); });
  it("ignores legal suffixes and punctuation", () => { expect(companyKey("ACME Trading Pvt. Ltd.")).toBe(companyKey("Acme Trading")); expect(companyKey("Company Ltd")).not.toBe(""); });
  it("parses websites", () => { expect(normaliseWebsite("WWW.Acme.com/about")?.domain).toBe("acme.com"); expect(normaliseWebsite("ftp://acme.com")).toBeNull(); });
  const who = { company_key: "acme", country: "France", email: "a@gmail.com", email_domain: "gmail.com", website_domain: "facebook.com" };
  it("never uses shared domains as an identity", () => expect(businessKeys(who).some((k) => k.startsWith("domain:"))).toBe(false));
  it("raises hints", () => expect(reviewFlags({ ...who, delivery_country: "Spain" })).toEqual(["free_email", "shared_website", "country_mismatch"]));
});

describe("workflow", () => {
  it("keeps approval, rejection and dispatch with admins", () => {
    expect(allowedTransitions("pending_verification", "reviewer")).toEqual(["under_review"]);
    expect(allowedTransitions("under_review", "reviewer")).toEqual(["pending_verification"]);
    expect(allowedTransitions("preparing", "reviewer")).toEqual([]);
  });
  it("can't dispatch straight from pending", () => expect(allowedTransitions("pending_verification", "admin")).not.toContain("dispatched"));
  it("maps only approved requests to a zero-value draft order", () => {
    const r = { status: "approved" as const, reference: "ELV-1", email: "a@b.co", contact_name: "Ada Byron", company_name: "B", address: "1", city: "c", region: "r", postal_code: "1", delivery_country: "France", phone: "+1", items: [{ product_slug: "x", product_name: "X", category: "y", quantity: 5 }] };
    expect(toDraftOrderInput(r).lineItems[0].originalUnitPrice).toBe("0.00");
    expect(() => toDraftOrderInput({ ...r, status: "pending_verification" })).toThrow();
  });
});

describe("passwords and catalogue", () => {
  it("verifies hashes", async () => { const h = hashPassword("correct horse"); expect(await verifyPassword("correct horse", h)).toBe(true); expect(await verifyPassword("wrong", h)).toBe(false); });
  it("has unique slugs, valid categories and an image for everything", () => {
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
    for (const p of products) { expect(categories.some((c) => c.slug === p.category && c.status === "available")).toBe(true); expect(existsSync(`public${productImage(p.slug)}`), p.slug).toBe(true); }
    for (const c of categories) expect(existsSync(`public${c.image}`), c.slug).toBe(true);
  });
});

describe("hosting", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  const forged = new Headers({ "x-forwarded-for": "6.6.6.6" });
  it("uses Netlify's own visitor address over a forged header", () => {
    vi.stubGlobal("Netlify", { context: { ip: "203.0.113.7" } });
    expect(clientIp(forged)).toBe("203.0.113.7");
  });
  it("ignores forwarded headers without a trusted proxy", () => {
    vi.stubEnv("TRUST_PROXY", "false"); vi.stubEnv("VERCEL", "");
    expect(clientIp(forged)).toBeNull();
    vi.stubEnv("VERCEL", "1"); // Vercel sets the header itself
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9" }))).toBe("203.0.113.9");
  });
  it("prefers SITE_URL, then the host's address, and ignores a stray URL elsewhere", () => {
    vi.stubEnv("SITE_URL", ""); vi.stubEnv("SITE_ID", ""); vi.stubEnv("URL", "https://demo.netlify.app/");
    expect(siteUrl()).toBe("http://localhost:3000");
    vi.stubEnv("SITE_ID", "x");
    expect(siteUrl()).toBe("https://demo.netlify.app");
    vi.stubEnv("SITE_ID", ""); vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "demo.vercel.app");
    expect(siteUrl()).toBe("https://demo.vercel.app");
    vi.stubEnv("RENDER_EXTERNAL_URL", "https://demo.onrender.com");
    expect(siteUrl()).toBe("https://demo.onrender.com");
    vi.stubEnv("SITE_URL", "https://www.example.com");
    expect(siteUrl()).toBe("https://www.example.com");
  });
});
