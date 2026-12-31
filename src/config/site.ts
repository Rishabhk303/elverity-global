/**
 * The one place to change the brand name and business details.
 * Anything left as null is shown on the site as a clearly marked placeholder.
 */
export const site = {
  brand: "Elverity",
  suffix: "Global",
  get name() {
    return `${this.brand} ${this.suffix}`;
  },
  tagline: "Connecting Manufacturers to Global Markets.",
  description:
    "An India-based B2B sourcing and procurement partner connecting international businesses with packaging manufacturing and supply partners.",
  contact: {
    email: null as string | null,
    phone: null as string | null,
    address: null as string | null,
    linkedin: null as string | null, // full https:// URL
  },
  /** Shown on the legal pages. Fill in once registered details are confirmed. */
  legal: { entityName: null as string | null, jurisdiction: null as string | null },
} as const;

/**
 * NEXT_PUBLIC_DEMO_MODE, for showing the site before launch. Fixed when the site is built, so changing it needs a rebuild.
 *   "true": no database; forms send and save nothing and the dashboard is off.
 *   "test": everything works, with a notice that this is a test website.
 * Both ask search engines not to list the site.
 */
export const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
export const isTest = process.env.NEXT_PUBLIC_DEMO_MODE === "test";

export const sampleRules = { maxProducts: 3, maxPieces: 50, defaultQuantity: 10 } as const;

/** The address the host gives the site. Vercel's has no https://; Netlify's URL counts only alongside SITE_ID. */
const hostUrl = () => {
  const { RENDER_EXTERNAL_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel, SITE_ID, URL: netlify } = process.env;
  return RENDER_EXTERNAL_URL || (vercel && `https://${vercel}`) || (SITE_ID ? netlify : undefined);
};

/** Server-side only: the public address used in links, sitemap and Open Graph tags. */
export const siteUrl = () => (process.env.SITE_URL || hostUrl() || "http://localhost:3000").replace(/\/+$/, "");
