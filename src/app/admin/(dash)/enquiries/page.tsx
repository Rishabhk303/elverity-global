import { enquiryAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/button";
import { getProduct } from "@/data/catalogue";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";

export default async function Enquiries() {
  await requireUser();
  const rows = await query<{ id: string; name: string; company: string; email: string; country: string; subject: string; message: string; product_slug: string; handled: boolean; is_demo: boolean; created_at: Date }>("SELECT * FROM enquiries ORDER BY handled, created_at DESC LIMIT 200");
  return (
    <>
      <h1 className="text-3xl">Enquiries</h1>
      <p className="mt-2 text-muted">The latest 200 contact and bulk quote enquiries, open ones first.</p>
      {rows.length === 0 && <p className="mt-8 rounded-card border border-line bg-white p-10 text-center text-muted">No enquiries yet. Messages from the contact form appear here.</p>}
      <ul className="mt-7 space-y-4">{rows.map((e) => (
        <li key={e.id} className={`rounded-card border border-line p-6 ${e.handled ? "" : "bg-white"}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><h2 className="text-lg">{e.company}: {e.subject}{e.handled && <span className="font-normal text-muted"> (handled)</span>}</h2><p className="mt-1 text-[0.9375rem] text-muted">{e.name} · <a href={`mailto:${e.email}`} className="underline underline-offset-4">{e.email}</a> · {e.country} · {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(e.created_at)}{e.is_demo && " · Demo"}</p></div>
            <form action={enquiryAction}><input type="hidden" name="id" value={e.id} /><button className={buttonClass(e.handled ? "outline" : "sage", "min-h-10!")}>{e.handled ? "Reopen" : "Mark as handled"}</button></form>
          </div>
          {e.product_slug && <p className="mt-3 font-semibold">Product: {getProduct(e.product_slug)?.name ?? e.product_slug}</p>}
          <p className="mt-3 max-w-3xl leading-relaxed break-words whitespace-pre-line">{e.message}</p>
        </li>
      ))}</ul>
    </>
  );
}
