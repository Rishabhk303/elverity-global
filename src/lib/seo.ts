import type { Metadata } from "next";
import { site } from "@/config/site";

/** Page metadata with a canonical URL and matching Open Graph tags. */
export function pageMeta(title: string, description: string, path: string, image = "/images/og.jpg"): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { title: `${title} | ${site.name}`, description, url: path, siteName: site.name, type: "website", images: [image] } };
}
