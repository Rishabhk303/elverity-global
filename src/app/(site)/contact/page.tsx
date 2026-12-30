import { ContactForm } from "@/components/contact-form";
import { ContactValue, contactRows } from "@/components/contact-details";
import { PageIntro } from "@/components/sections";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("Contact Us", "Discuss your packaging procurement requirements: product details, bulk quotes, custom printing and long-term supply.", "/contact");
const subjects: Record<string, string> = { quote: "Bulk quote", details: "Product details and specifications" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Contact({ searchParams }: Props) {
  const q = await searchParams;
  const product = typeof q.product === "string" ? q.product : "";
  const subject = (typeof q.subject === "string" && Object.hasOwn(subjects, q.subject) && subjects[q.subject]) || "";
  return (
    <>
      <PageIntro title="Tell us what you need to source">Share your requirement and we will review suitable products, specifications and next steps.</PageIntro>
      <div className="wrap grid gap-12 pb-24 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
        <ContactForm key={`${product}|${subject}`} productSlug={product} subject={subject} />
        <aside className="self-start rounded-card bg-mist p-7 sm:p-9"><h2 className="text-xl">Contact details</h2><dl className="mt-6 space-y-6">{contactRows.map((r) => <div key={r.label}><dt className="text-sm text-soft">{r.label}</dt><dd className="mt-1 text-lg [&_.text-muted]:text-soft"><ContactValue row={r} /></dd></div>)}</dl></aside>
      </div>
    </>
  );
}
