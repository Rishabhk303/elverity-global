import Image from "next/image";
import { ButtonLink, TextLink } from "@/components/button";
import { SampleForm } from "@/components/sample-form";
import { sampleRules } from "@/config/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Free B2B Packaging Sample Box", "Eligible businesses can request a complimentary packaging sample box: up to 3 product types and 50 pieces, with free shipping for approved requests.", "/free-samples", "/images/sample-box.webp");
const offer = [
  `Up to ${sampleRules.maxProducts} different product types`, `Up to ${sampleRules.maxPieces} sample pieces in total across your selection`, "Free shipping for approved sample requests",
  "One complimentary box per approved business", "For eligible, verified businesses, not individual consumers", "Delivery to a valid business address",
];
const next = [
  ["We verify your business", "A person reviews your company name, website, email and delivery address. No request is approved automatically."],
  ["We confirm what's possible", "We check product availability, destination restrictions and shipping feasibility, then contact eligible requests."],
  ["We dispatch the box", "If your request is approved, you receive tracking details once the box has been sent."],
];
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Samples({ searchParams }: Props) {
  const { category } = await searchParams;
  return (
    <>
      <section className="bg-mist">
        <div className="grid items-center lg:grid-cols-2">
          <div className="wrap-half py-12 lg:py-16">
            <h1 className="h-display">Experience the Quality Before You Procure.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-soft">Request your complimentary packaging sample box and explore our products before making a bulk procurement decision.</p>
            <ul className="mt-8 grid max-w-xl gap-x-8 gap-y-3 sm:grid-cols-2">{offer.map((o) => <li key={o} className="flex gap-3 leading-snug"><span aria-hidden className="mt-2 h-0.5 w-4 shrink-0 bg-brown" />{o}</li>)}</ul>
            <ButtonLink href="#request" className="mt-9">Start Your Request</ButtonLink>
          </div>
          <Image src="/images/sample-box.webp" alt="An open carton holding a paper bag and cups, with a foil container and cup in front" width={1500} height={1200} priority sizes="(min-width: 1024px) 50vw, 100vw" className="h-full w-full object-cover" />
        </div>
      </section>
      <section id="request" aria-label="Sample request form" className="wrap scroll-mt-20 py-14 lg:py-20"><SampleForm focusCategory={typeof category === "string" ? category : undefined} /></section>
      <section aria-labelledby="after" className="border-t border-line bg-white py-16 lg:py-24">
        <div className="wrap">
          <h2 id="after" className="h-section">What happens after you apply</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">{next.map(([t, d], i) => <li key={t} className="border-t-2 border-brown/60 pt-5"><span className="text-sm font-bold text-brown-ink">{i + 1}</span><h3 className="mt-2 text-xl">{t}</h3><p className="mt-3 leading-relaxed text-muted">{d}</p></li>)}</ol>
          <p className="mt-12"><TextLink href="/sample-terms">Read the Sample Programme Terms</TextLink></p>
        </div>
      </section>
    </>
  );
}
