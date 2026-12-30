import Image from "next/image";
import Link from "next/link";
import { type Category, type Product, productHref, productImage } from "@/data/catalogue";
import { AddToSampleBox } from "./add-to-sample-box";
import { ButtonLink } from "./button";

export function CategoryCard({ c }: { c: Category }) {
  const soon = c.status === "coming-soon";
  const img = <Image src={c.image} alt={c.imageAlt} width={1200} height={960} sizes="(min-width: 768px) 50vw, 100vw" className={`aspect-[5/4] w-full object-cover transition-transform duration-500 ${soon ? "" : "group-hover:scale-[1.02]"}`} />;
  return (
    <article className="group flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card">
      <div className="relative overflow-hidden">
        {soon ? img : <Link href={`/products/${c.slug}`} tabIndex={-1} aria-hidden>{img}</Link>}
        {soon && <p className="absolute top-5 left-5 rounded-full bg-white px-4 py-1.5 text-sm font-semibold">Coming soon</p>}
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <h3 className="text-2xl">{soon ? c.name : <Link href={`/products/${c.slug}`}>{c.name}</Link>}</h3>
        <p className="mt-3 flex-1 leading-relaxed text-muted">{c.description}</p>
        {!soon && (
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href={`/products/${c.slug}`} aria-label={`Explore ${c.name}`}>Explore Products</ButtonLink>
            <ButtonLink look="sage" href={`/free-samples?category=${c.slug}#request`} aria-label={`Request samples of ${c.name}`}>Request Samples</ButtonLink>
          </div>
        )}
      </div>
    </article>
  );
}

export function ProductCard({ p }: { p: Product }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-card border border-line bg-white">
      <Link href={productHref(p)} className="flex-1">
        <div className="overflow-hidden"><Image src={productImage(p.slug)} alt={p.imageAlt} width={1000} height={1000} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" /></div>
        <div className="p-6 pb-0">
          <h3 className="text-xl">{p.name}</h3>
          <p className="mt-2 leading-relaxed text-muted">{p.summary}</p>
          <span aria-hidden className="mt-4 inline-block text-[0.9375rem] font-semibold underline decoration-brown decoration-2 underline-offset-[6px]">View details</span>
        </div>
      </Link>
      {p.sampleAvailable && <AddToSampleBox slug={p.slug} name={p.name} className="p-6" />}
    </article>
  );
}
