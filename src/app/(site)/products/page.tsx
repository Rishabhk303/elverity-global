import { CategoryCard, ProductCard } from "@/components/cards";
import { TextLink } from "@/components/button";
import { ContactBand, PageIntro } from "@/components/sections";
import { availableCategories, comingSoon, productsIn } from "@/data/catalogue";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Packaging Products for B2B Buyers", "Browse paper bags, paper cups, food-service packaging, plates and aluminium foil products available to source through manufacturing partners in India.", "/products");

export default function Products() {
  return (
    <>
      <PageIntro title="Packaging products for B2B procurement">Browse by category, add up to three products to a sample box, or ask for specifications and a bulk quote. Prices and minimum quantities are confirmed for each enquiry.</PageIntro>
      <nav aria-label="Jump to category" className="wrap flex flex-wrap gap-2.5">
        {availableCategories.map((c) => <a key={c.slug} href={`#${c.slug}`} className="rounded-full border border-ink/25 bg-white px-5 py-2.5 text-[0.9375rem] font-semibold transition-colors hover:bg-sage">{c.name}</a>)}
      </nav>
      {availableCategories.map((c) => (
        <section key={c.slug} id={c.slug} aria-labelledby={`${c.slug}-h`} className="wrap pt-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl"><h2 id={`${c.slug}-h`} className="h-section">{c.name}</h2><p className="mt-3 text-lg leading-relaxed text-muted">{c.description}</p></div>
            <TextLink href={`/products/${c.slug}`} className="shrink-0">About {c.name.toLowerCase()}</TextLink>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{productsIn(c.slug).map((p) => <ProductCard key={p.slug} p={p} />)}</div>
        </section>
      ))}
      <section aria-labelledby="soon" className="wrap py-20 lg:py-28"><h2 id="soon" className="h-section">In development</h2><div className="mt-10 grid gap-7 md:grid-cols-2">{comingSoon.map((c) => <CategoryCard key={c.slug} c={c} />)}</div></section>
      <ContactBand />
    </>
  );
}
