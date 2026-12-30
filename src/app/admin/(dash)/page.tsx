import Link from "next/link";
import { buttonClass } from "@/components/button";
import { StatusBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/auth";
import { flagLabels } from "@/lib/business";
import { dashboardStats, listRequests, PAGE_SIZE } from "@/lib/samples";
import { statuses, statusLabels } from "@/lib/status";

const day = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);

function Bars({ title, unit, rows }: { title: string; unit: string; rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section className="rounded-card border border-line bg-white p-6">
      <h2 className="text-lg">{title}</h2>
      {rows.length ? (
        <table className="mt-4 w-full text-[0.9375rem]"><thead className="sr-only"><tr><th>{title}</th><th>{unit}</th></tr></thead><tbody>
          {rows.map((r) => <tr key={r.label} title={`${r.label}: ${r.n} ${unit}`} className="hover:bg-canvas"><th scope="row" className="w-[45%] py-1.5 pr-4 text-left font-normal">{r.label}</th><td><span className="flex items-center gap-2.5"><span aria-hidden className="h-3.5 rounded-r bg-[#5f8a72]" style={{ width: `${(r.n / max) * 82}%` }} /><span className="tabular-nums">{r.n}</span></span></td></tr>)}
        </tbody></table>
      ) : <p className="mt-3 text-muted">Appears once requests come in.</p>}
    </section>
  );
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Dashboard({ searchParams }: Props) {
  await requireUser();
  const raw = await searchParams;
  const get = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string).trim().slice(0, 200) : "");
  const status = (statuses as readonly string[]).includes(get("status")) ? get("status") : "";
  const f = { q: get("q"), status, country: get("country"), page: Math.min(100_000, Math.max(1, parseInt(get("page"), 10) || 1)) };
  const [stats, { total, rows }] = await Promise.all([dashboardStats(), listRequests(f)]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (page: number) => `/admin?${new URLSearchParams({ q: f.q, status: f.status, country: f.country, page: String(page) })}`;
  const filtered = f.q || f.status || f.country;
  const control = "h-11 rounded-lg border border-field bg-white px-3";
  return (
    <>
      <h1 className="text-3xl">Sample requests</h1>
      {stats.demo > 0 && <p className="mt-4 rounded-lg bg-cream px-4 py-3 text-[0.9375rem]">These figures include {stats.demo} fictional demo {stats.demo === 1 ? "request" : "requests"}. Remove them before launch with <code>seed-demo.mjs --remove</code>.</p>}
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
        {([["Total requests", stats.total], ["Pending verification", stats.pending], ["Approved, not yet sent", stats.approved], ["Dispatched", stats.dispatched], ["Delivered", stats.delivered]] as const).map(([l, n]) => <div key={l} className="flex flex-col-reverse justify-end bg-white p-5"><dt className="text-[0.9375rem] text-muted">{l}</dt><dd className="text-4xl font-semibold tracking-tight">{n}</dd></div>)}
      </dl>
      <div className="mt-6 grid gap-6 lg:grid-cols-2"><Bars title="Requests by country" unit="requests" rows={stats.byCountry.slice(0, 6)} /><Bars title="Most requested products" unit="requests" rows={stats.byProduct} /></div>
      <form className="mt-8 flex flex-wrap items-end gap-3">
        <label className="grow"><span className="mb-1.5 block text-sm font-semibold">Company, email or reference</span><input name="q" type="search" defaultValue={f.q} className={`${control} w-full`} /></label>
        <label><span className="mb-1.5 block text-sm font-semibold">Status</span><select name="status" defaultValue={f.status} className={control}><option value="">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
        <label><span className="mb-1.5 block text-sm font-semibold">Country</span><select name="country" defaultValue={f.country} className={`${control} max-w-52`}><option value="">All countries</option>{stats.byCountry.map((c) => c.label).sort().map((c) => <option key={c}>{c}</option>)}</select></label>
        <button className={buttonClass("primary", "min-h-11!")}>Filter</button>
        {filtered && <Link href="/admin" className="py-2.5 font-semibold underline underline-offset-4">Clear</Link>}
      </form>
      <div className="mt-5 overflow-x-auto rounded-card border border-line bg-white">
        <table className="w-full min-w-[60rem] text-left text-[0.9375rem]">
          <thead className="border-b border-line text-sm text-muted"><tr>{["Company", "Country", "Products", "Pieces", "Review hints", "Submitted", "Status"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id} className="align-top hover:bg-canvas">
                <td className="px-5 py-4"><Link href={`/admin/requests/${r.id}`} className="font-semibold underline decoration-brown underline-offset-4">{r.company_name}</Link><span className="mt-1 block text-sm text-muted">{r.email}</span><span className="block text-sm text-muted">{r.reference}{r.is_demo && " · Demo"}</span></td>
                <td className="px-5 py-4">{r.country}</td><td className="px-5 py-4">{r.items.map((i) => <span key={i.product_slug} className="block">{i.product_name} × {i.quantity}</span>)}</td><td className="px-5 py-4 tabular-nums">{r.total_quantity}</td>
                <td className="max-w-56 px-5 py-4 text-sm">{r.flags.length ? r.flags.map((x) => <span key={x} className="block">{flagLabels[x] ?? x}</span>) : <span className="text-muted">None</span>}</td><td className="px-5 py-4 whitespace-nowrap">{day(r.created_at)}</td><td className="px-5 py-4"><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-10 text-center text-muted">{filtered ? "No requests match these filters." : "No sample requests yet. New ones appear here as Pending Verification."}</p>}
      </div>
      <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-[0.9375rem]"><span className="text-muted">{total} {total === 1 ? "request" : "requests"}, page {Math.min(f.page, pages)} of {pages}</span><span className="flex gap-5 font-semibold">{f.page > 1 && <Link href={link(f.page - 1)} className="underline underline-offset-4">Previous</Link>}{f.page < pages && <Link href={link(f.page + 1)} className="underline underline-offset-4">Next</Link>}</span></nav>
    </>
  );
}
