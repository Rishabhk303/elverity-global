import Image from "next/image";
import { ContactBand, PageIntro } from "@/components/sections";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("About Us", "We are an India-based B2B sourcing and procurement partner, starting with packaging and working with a network of manufacturing and supply partners.", "/about");
const values = [
  ["Trust and Transparency", "We say what is confirmed, what is not, and who is responsible for what."],
  ["Responsible Sourcing", "We ask for evidence before repeating an environmental or material claim."],
  ["Customer-Centricity", "The buyer's use, market and constraints come before the catalogue."],
  ["Global Collaboration", "Clear communication between buyers and suppliers across time zones."],
  ["Long-Term Partnerships", "We would rather build a repeat relationship than win a single order."],
  ["Operational Excellence", "Written specifications, careful follow-up and steady improvement."],
];
export default function About() {
  return (
    <>
      <PageIntro title="Building Better Connections for Global Trade.">We believe international trade should be simpler, more transparent and more sustainable.</PageIntro>
      <div className="wrap grid items-center gap-12 pb-20 lg:grid-cols-2 lg:gap-20 lg:pb-28">
        <Image src="/images/category-paper-bags.webp" alt="Kraft, sage and white paper bags" width={1200} height={960} priority sizes="(min-width: 1024px) 50vw, 100vw" className="w-full rounded-card" />
        <div className="space-y-5 text-lg leading-relaxed text-muted">
          <p>Our mission is to connect businesses with dependable sourcing opportunities and help manufacturers reach new markets through a more accessible procurement ecosystem.</p>
          <p>Starting with packaging, we aim to build a global B2B network that supports businesses with product discovery, supplier coordination and procurement solutions.</p>
          <p>We believe responsible sourcing, long-term partnerships and operational transparency are essential to the future of global commerce.</p>
          <p className="border-l-2 border-brown pl-5 text-base text-ink">We are a sourcing and procurement partner, not the manufacturer of every product shown. Products come from a network of manufacturing and supply partners.</p>
        </div>
      </div>
      <div className="grid md:grid-cols-2">
        {[["Mission", "To simplify global procurement by connecting businesses with reliable manufacturing and sourcing partners while encouraging more responsible and sustainable trade practices.", "bg-sage"], ["Vision", "To build a trusted global B2B sourcing ecosystem that enables businesses and manufacturers to grow through transparent, efficient and sustainable international trade.", "bg-mist"]].map(([t, d, bg]) => (
          <section key={t} className={`${bg} px-6 py-14 sm:px-12 lg:px-20 lg:py-20`}><h2 className="text-2xl">{t}</h2><p className="mt-4 max-w-xl text-xl leading-relaxed">{d}</p></section>
        ))}
      </div>
      <section aria-labelledby="values" className="wrap py-20 lg:py-28">
        <h2 id="values" className="h-section">What we value</h2>
        <dl className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{values.map(([t, d]) => <div key={t} className="border-t-2 border-brown/60 pt-5"><dt className="text-xl font-semibold tracking-tight">{t}</dt><dd className="mt-2 leading-relaxed text-muted">{d}</dd></div>)}</dl>
      </section>
      <ContactBand />
    </>
  );
}
