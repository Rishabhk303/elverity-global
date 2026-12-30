import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";
import { availableCategories, productHref, products } from "@/data/catalogue";
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/products", "/free-samples", "/our-approach", "/about", "/contact", "/privacy", "/terms", "/sample-terms", ...availableCategories.map((c) => `/products/${c.slug}`), ...products.map(productHref)].map((p) => ({ url: siteUrl() + p }));
}
