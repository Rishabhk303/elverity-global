import { ContactBand, PageIntro, SampleBand } from "@/components/sections";
import { processSteps } from "@/data/process";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Our Sourcing Approach", "How we handle international packaging sourcing: from understanding requirements and aligning specifications to samples, commercial terms and export coordination.", "/our-approach");
export default function Approach() {
  return (
    <>
      <PageIntro title="Our sourcing approach">A proposed seven-step process that keeps requirements, specifications and responsibilities clear before you commit to an order.</PageIntro>
      <section aria-label="Process" className="border-y border-line bg-white py-16 lg:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.7fr_1fr] lg:gap-20">
          <ol>
            {processSteps.map((s, i) => (
              <li key={s.title} className="relative grid grid-cols-[3rem_1fr] gap-5 pb-12 last:pb-0 sm:gap-7">
                {i < processSteps.length - 1 && <span aria-hidden className="absolute top-12 bottom-0 left-6 w-px bg-brown/50" />}
                <span className="grid size-12 place-items-center rounded-full bg-sage text-lg font-bold">{i + 1}</span>
                <div className="pt-2"><h2 className="text-2xl leading-snug">{s.title}</h2><p className="mt-3 max-w-xl text-lg leading-relaxed text-muted">{s.body}</p></div>
              </li>
            ))}
          </ol>
          <aside className="self-start rounded-card bg-mist p-7 sm:p-9 lg:sticky lg:top-28">
            <h2 className="text-xl">Confirmed product by product</h2>
            <p className="mt-3 leading-relaxed text-soft">Nothing below is standard across the catalogue. Each is confirmed for the item and order in question.</p>
            <ul className="mt-6 divide-y divide-ink/15 border-y border-ink/15">{["Specifications", "Availability", "Minimum order quantities", "Lead times", "Certificates and test documents", "Commercial and delivery terms"].map((x) => <li key={x} className="py-3 font-medium">{x}</li>)}</ul>
          </aside>
        </div>
      </section>
      <SampleBand />
      <ContactBand />
    </>
  );
}
