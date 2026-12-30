import type { Metadata } from "next";
import { getImageProps } from "next/image";
import { ButtonLink, TextLink } from "@/components/button";
import { CategoryCard } from "@/components/cards";
import { ContactBand, SampleBand } from "@/components/sections";
import { site, siteUrl } from "@/config/site";
import { availableCategories, comingSoon } from "@/data/catalogue";
import { processSteps } from "@/data/process";

export const metadata: Metadata = {
  title: { absolute: `${site.name} | Global Packaging Procurement from India` },
  description: "B2B packaging sourcing from India: paper bags, paper cups, food-service packaging and aluminium foil through manufacturing and supply partners. Request samples.",
  alternates: { canonical: "/" },
};

const capabilities = [
  ["Product Sourcing", "We look for packaging formats that fit your use, volume and market among our manufacturing and supply partners."],
  ["Supplier Coordination", "One point of contact for enquiries, clarifications and follow-up with the partners involved."],
  ["Quality and Specification Alignment", "We help set out the agreed specification in writing. Testing or inspection can be discussed for each order and is not assumed."],
  ["Export and Procurement Support", "Support with order and export coordination, subject to confirmation and to the arrangements for each product."],
];

function HeroImage() {
  const common = { alt: "Paper bags, paper cups, plates, foil containers and a foil roll arranged together", sizes: "100vw" };
  const { props: { srcSet: wide } } = getImageProps({ ...common, src: "/images/hero-wide.webp", width: 2400, height: 1200, quality: 75 });
  const { props: rest } = getImageProps({ ...common, src: "/images/hero.webp", width: 1600, height: 1200, quality: 75, loading: "eager", fetchPriority: "high" });
  return (
    <picture>
      <source media="(min-width: 1280px)" srcSet={wide} sizes="100vw" />
      <img {...rest} alt={common.alt} className="w-full object-cover xl:absolute xl:inset-0 xl:h-full xl:object-right" />
    </picture>
  );
}

export default function Home() {
  const org = { "@context": "https://schema.org", "@type": "Organization", name: site.name, url: siteUrl(), description: site.description };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, "\\u003c") }} />
      <section className="relative overflow-hidden bg-sage/50 xl:h-[min(50vw,47.5rem)]">
        <div className="wrap relative z-10 pt-12 pb-10 sm:pt-16 xl:flex xl:h-full xl:items-center xl:py-0">
          <div className="max-w-2xl xl:max-w-[31rem]">
            <h1 className="h-display">Connecting Manufacturers to Global Markets.</h1>
            <p className="mt-5 text-xl font-semibold">Your Trusted Partner for Global Packaging Procurement.</p>
            <p className="mt-4 text-lg leading-relaxed text-soft">We simplify international packaging procurement by connecting businesses with reliable manufacturing partners, thoughtfully sourced products and coordinated global supply solutions.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/products">Explore Products</ButtonLink>
              <ButtonLink href="/free-samples" look="outline">Request Free Samples</ButtonLink>
            </div>
          </div>
        </div>
        <HeroImage />
      </section>

      <section aria-labelledby="what" className="wrap grid gap-12 py-20 lg:grid-cols-[1fr_1.5fr] lg:gap-20 lg:py-28">
        <div>
          <h2 id="what" className="h-section">Global Sourcing. Simplified Procurement.</h2>
          <p className="lead mt-5">We help businesses discover, source and procure packaging products through a network of manufacturing and supply partners in India.</p>
        </div>
        <dl className="grid gap-x-12 sm:grid-cols-2">
          {capabilities.map(([t, d]) => <div key={t} className="border-t-2 border-brown/60 pt-5 pb-10"><dt className="text-xl font-semibold tracking-tight">{t}</dt><dd className="mt-3 leading-relaxed text-muted">{d}</dd></div>)}
        </dl>
      </section>

      <section aria-labelledby="solutions" className="border-y border-line bg-white py-20 lg:py-28">
        <div className="wrap">
          <h2 id="solutions" className="h-section">Explore Our Packaging Solutions</h2>
          <div className="mt-12 grid gap-7 md:grid-cols-2">{availableCategories.map((c) => <CategoryCard key={c.slug} c={c} />)}</div>
        </div>
      </section>

      <SampleBand />

      <section aria-labelledby="process" className="wrap pb-20 lg:pb-28">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="process" className="h-section max-w-xl">From first brief to agreed order</h2>
          <TextLink href="/our-approach">See our sourcing approach</TextLink>
        </div>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 3, 4, 6].map((n, i) => (
            <li key={n} className="border-t border-line pt-5"><span className="text-sm font-bold text-brown-ink">{i + 1}</span><h3 className="mt-2 text-lg leading-snug">{processSteps[n].title}</h3><p className="mt-2 leading-relaxed text-muted">{processSteps[n].short}</p></li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="next" className="border-t border-line bg-white py-20 lg:py-28">
        <div className="wrap">
          <h2 id="next" className="h-section">Where we plan to go next</h2>
          <p className="lead mt-5 max-w-2xl">Packaging is our starting point. These categories are in development and are not open for enquiries or orders yet.</p>
          <div className="mt-12 grid gap-7 md:grid-cols-2">{comingSoon.map((c) => <CategoryCard key={c.slug} c={c} />)}</div>
        </div>
      </section>
      <ContactBand />
    </>
  );
}
