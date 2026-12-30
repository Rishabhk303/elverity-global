import { site } from "@/config/site";
import { PageIntro } from "./sections";
export const entity = site.legal.entityName ?? "[registered business name to be added]";
export const jurisdiction = site.legal.jurisdiction ?? "[jurisdiction to be confirmed]";
export const contactEmail = site.contact.email ?? "[company email to be added]";
export function Legal({ title, sections }: { title: string; sections: [string, ...React.ReactNode[]][] }) {
  return (
    <>
      <PageIntro title={title} />
      <div className="wrap pb-24">
        <p className="max-w-3xl rounded-card bg-cream p-6 leading-relaxed"><strong>Draft for legal review.</strong> This page describes how the website works today. It should be reviewed by a qualified lawyer and completed with registered business details before launch.</p>
        <div className="mt-12 max-w-3xl space-y-10">{sections.map(([h, ...ps]) => <section key={h}><h2 className="text-2xl">{h}</h2>{ps.map((p, i) => <p key={i} className="mt-3 text-lg leading-relaxed text-soft">{p}</p>)}</section>)}</div>
      </div>
    </>
  );
}
