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
 * Demo mode, for showing the site without a database: forms send and save nothing, the dashboard is off,
 * and search engines are asked not to list it. Fixed when the site is built, so changing it needs a rebuild.
 */
export const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const sampleRules = { maxProducts: 3, maxPieces: 50, defaultQuantity: 10 } as const;

/** The address the host gives the site. Vercel's has no https://; Netlify's URL counts only alongside SITE_ID. */
const hostUrl = () => {
  const { RENDER_EXTERNAL_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel, SITE_ID, URL: netlify } = process.env;
  return RENDER_EXTERNAL_URL || (vercel && `https://${vercel}`) || (SITE_ID ? netlify : undefined);
};

/** Server-side only: the public address used in links, sitemap and Open Graph tags. */
export const siteUrl = () => (process.env.SITE_URL || hostUrl() || "http://localhost:3000").replace(/\/+$/, "");
