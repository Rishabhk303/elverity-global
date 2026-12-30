import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToSampleBox } from "@/components/add-to-sample-box";
import { ButtonLink } from "@/components/button";
import { ProductCard } from "@/components/cards";
import { getCategory, getProduct, productHref, productImage, products, productsIn } from "@/data/catalogue";
import { pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ category: string; product: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ category: p.category, product: p.slug }));
export async function generateMetadata({ params }: Props) {
  const p = getProduct((await params).product);
  return p ? pageMeta(`${p.name}: B2B Sourcing from India`, `${p.summary} ${p.name} sourced through supply partners in India. Request specifications, samples or a bulk quote.`, productHref(p), productImage(p.slug)) : {};
}

export default async function ProductPage({ params }: Props) {
  const { category, product } = await params;
  const p = getProduct(product);
  const c = getCategory(category);
  if (!p || !c || p.category !== category) notFound();
  const enquire = (subject: string) => `/contact?product=${p.slug}&subject=${subject}`;
  const rows: [string, string | null][] = [
    ["Material", p.material], ["Available sizes", p.sizes], ["Available colours", p.colours],
    ["Customisation", p.customisation.join(", ") || null], ["Printing", p.printing],
    ["Minimum order quantity", p.moq], ["Packaging details", p.packaging], ...Object.entries(p.specifications),
  ];
  const related = productsIn(category).filter((x) => x.slug !== p.slug).slice(0, 3);
  return (
    <>
      <div className="wrap pt-10">
        <nav aria-label="Breadcrumb" className="text-sm text-muted"><ol className="flex flex-wrap gap-2">
          {[["Products", "/products"], [c.name, `/products/${c.slug}`]].map(([l, h]) => <li key={h} className="flex gap-2"><Link href={h} className="hover:text-ink hover:underline underline-offset-4">{l}</Link><span aria-hidden>/</span></li>)}<li aria-current="page" className="text-ink">{p.name}</li>
        </ol></nav>
      </div>
      <div className="wrap grid gap-10 pt-8 pb-20 lg:grid-cols-2 lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Image src={productImage(p.slug)} alt={p.imageAlt} width={1000} height={1000} priority sizes="(min-width: 1024px) 50vw, 100vw" className="w-full rounded-card" />
          <p className="mt-3 text-sm text-muted">Illustrative render. The supplied product may differ and is confirmed by specification and sample.</p>
        </div>
        <div>
          <h1 className="h-section">{p.name}</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted">{p.description}</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <ButtonLink href={enquire("quote")}>Request Bulk Quote</ButtonLink>
            {p.sampleAvailable && <AddToSampleBox slug={p.slug} name={p.name} />}
            <ButtonLink href={enquire("details")} look="outline" className="sm:col-span-2">Request Product Details</ButtonLink>
          </div>
          <h2 className="mt-12 text-2xl">Applications</h2>
          <ul className="mt-4 flex flex-wrap gap-2">{p.applications.map((a) => <li key={a} className="rounded-full bg-mist px-4 py-1.5 text-[0.9375rem]">{a}</li>)}</ul>
          <h2 className="mt-12 text-2xl">Specifications</h2>
          <dl className="mt-4 border-t border-line">
            {rows.map(([k, v]) => <div key={k} className="grid grid-cols-[2fr_3fr] gap-4 border-b border-line py-3.5"><dt className="text-muted">{k}</dt><dd className="font-medium">{v ?? <Link href={enquire("details")} className="font-normal text-brown-ink underline decoration-brown/60 underline-offset-4 hover:decoration-ink">Request specifications</Link>}</dd></div>)}
            <div className="grid grid-cols-[2fr_3fr] gap-4 border-b border-line py-3.5"><dt className="text-muted">Samples</dt><dd className="font-medium">{p.sampleAvailable ? "Available on request, subject to approval" : "Contact us"}</dd></div>
          </dl>
        </div>
      </div>
      <section aria-labelledby="related" className="border-t border-line bg-white py-16 lg:py-20"><div className="wrap"><h2 id="related" className="h-section">More {c.name.toLowerCase()}</h2><div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <ProductCard key={r.slug} p={r} />)}</div></div></section>
    </>
  );
}
