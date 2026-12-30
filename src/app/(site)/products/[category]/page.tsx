import Image from "next/image";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { ProductCard } from "@/components/cards";
import { ContactBand, PageIntro } from "@/components/sections";
import { availableCategories, getCategory, productsIn } from "@/data/catalogue";
import { pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => availableCategories.map((c) => ({ category: c.slug }));
export async function generateMetadata({ params }: Props) {
  const c = getCategory((await params).category);
  return c?.seo ? pageMeta(c.seo.title, c.seo.description, `/products/${c.slug}`) : {};
}

const tints = { sage: "bg-sage/60", blue: "bg-mist", cream: "bg-cream" };
export default async function CategoryPage({ params }: Props) {
  const c = getCategory((await params).category);
  if (!c || c.status !== "available") notFound();
  return (
    <>
      <div className={tints[c.tint]}>
        <div className="grid items-center lg:grid-cols-2">
          <PageIntro half title={c.name} crumbs={[["Products", "/products"]]}>
            <span className="text-soft">{c.description}</span>
            <span className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={`/free-samples?category=${c.slug}#request`}>Request Samples</ButtonLink>
              <ButtonLink look="outline" href="/contact?subject=quote">Request Bulk Quote</ButtonLink>
            </span>
          </PageIntro>
          <Image src={c.image} alt={c.imageAlt} width={1200} height={960} priority sizes="(min-width: 1024px) 50vw, 100vw" className="h-full w-full object-cover" />
        </div>
      </div>
      <section aria-label={`${c.name} range`} className="wrap py-16 lg:py-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{productsIn(c.slug).map((p) => <ProductCard key={p.slug} p={p} />)}</div>
        <p className="mt-10 max-w-2xl leading-relaxed text-muted">Specifications, minimum order quantities and availability differ by product and supply partner. We don&apos;t describe an item as recyclable, biodegradable or compostable unless there is product-level evidence for it. Ask us for the documents you need.</p>
      </section>
      <ContactBand />
    </>
  );
}
