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

export const sampleRules = { maxProducts: 3, maxPieces: 50, defaultQuantity: 10 } as const;

/** The address the host gives the site: Render sets RENDER_EXTERNAL_URL; Netlify sets SITE_ID and URL. */
const hostUrl = () => process.env.RENDER_EXTERNAL_URL || (process.env.SITE_ID ? process.env.URL : undefined);

/** Server-side only: the public address used in links, sitemap and Open Graph tags. */
export const siteUrl = () => (process.env.SITE_URL || hostUrl() || "http://localhost:3000").replace(/\/+$/, "");
