import Image from "next/image";
import Link from "next/link";
import { sampleRules } from "@/config/site";
import { ButtonLink } from "./button";

export function PageIntro({ title, children, crumbs, half }: { half?: boolean; title: string; children?: React.ReactNode; crumbs?: [string, string][] }) {
  return (
    <div className={`${half ? "wrap-half" : "wrap"} pt-10 pb-14 sm:pt-14 lg:pb-20`}>
      {crumbs && (
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-soft">
          <ol className="flex flex-wrap gap-2">{crumbs.map(([l, h]) => <li key={h} className="flex gap-2"><Link href={h} className="hover:text-ink hover:underline underline-offset-4">{l}</Link><span aria-hidden>/</span></li>)}<li aria-current="page" className="text-ink">{title}</li></ol>
        </nav>
      )}
      <h1 className="h-display max-w-4xl">{title}</h1>
      {children && <div className="lead mt-6 max-w-2xl">{children}</div>}
    </div>
  );
}

export function SampleBand() {
  return (
    <section aria-labelledby="sample-band" className="wrap py-16 lg:py-24">
      <div className="grid overflow-hidden rounded-[1.5rem] bg-mist lg:grid-cols-2">
        <Image src="/images/sample-box.webp" alt="An open carton holding a paper bag and cups, with a foil container and cup in front" width={1500} height={1200} sizes="(min-width: 1024px) 50vw, 100vw" className="h-full w-full object-cover" />
        <div className="flex flex-col justify-center p-7 sm:p-12 lg:p-14">
          <h2 id="sample-band" className="h-section">Experience the Quality Before You Procure.</h2>
          <p className="mt-5 text-lg leading-relaxed text-soft">Request your complimentary packaging sample box and explore our products before making a bulk procurement decision.</p>
          <dl className="mt-8 grid grid-cols-3 gap-4 border-y border-ink/15 py-6">
            {[[String(sampleRules.maxProducts), "product types, at most"], [String(sampleRules.maxPieces), "pieces in total, at most"], ["Free", "shipping if approved"]].map(([v, l]) => (
              <div key={l} className="flex flex-col-reverse justify-end gap-1"><dt className="text-sm leading-snug text-soft">{l}</dt><dd className="text-3xl font-semibold tracking-tight">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-6 text-[0.9375rem] leading-relaxed text-soft">For eligible, verified businesses. One box per approved business, subject to availability, destination restrictions and shipping feasibility.</p>
          <div className="mt-8"><ButtonLink href="/free-samples">Request Free Samples</ButtonLink></div>
        </div>
      </div>
    </section>
  );
}

export const ContactBand = () => (
  <section className="border-t border-line bg-white">
    <div className="wrap flex flex-col gap-8 py-16 lg:flex-row lg:items-center lg:justify-between lg:py-20">
      <div className="max-w-2xl"><h2 className="h-section">Have a specification or volume in mind?</h2><p className="lead mt-4">Tell us what you buy, where it needs to go and any standards it must meet. We will review what can be sourced.</p></div>
      <ButtonLink href="/contact" className="self-start lg:self-auto">Discuss Your Procurement Requirements</ButtonLink>
    </div>
  </section>
);
