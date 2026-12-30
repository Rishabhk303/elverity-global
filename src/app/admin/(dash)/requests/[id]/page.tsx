import Link from "next/link";
import { notFound } from "next/navigation";
import { checksAction, emailAction, noteAction, shippingAction, statusAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin-forms";
import { TextArea, TextField } from "@/components/fields";
import { StatusBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/auth";
import { flagLabels } from "@/lib/business";
import { query } from "@/lib/db";
import { findMatches, getRequest } from "@/lib/samples";
import { allChecks, allowedTransitions, checkLabels, holdsBox, type Status, statusLabels } from "@/lib/status";

const when = (d: Date) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(d) + " IST";
const verbs: Record<Status, string> = { pending_verification: "Return to Pending Verification", under_review: "Move to Under Review", approved: "Approve request", rejected: "Reject request", preparing: "Start preparing the box", dispatched: "Mark as Dispatched", delivered: "Mark as Delivered" };
const undo: Partial<Record<Status, Partial<Record<Status, string>>>> = { approved: { under_review: "Undo approval" }, rejected: { under_review: "Reopen for review" }, preparing: { approved: "Back to Approved" }, dispatched: { preparing: "Undo dispatch" }, delivered: { dispatched: "Undo delivery" } };
const card = "rounded-card border border-line bg-white p-6";
const Rows = ({ rows }: { rows: [string, React.ReactNode][] }) => <dl className="mt-4 divide-y divide-line">{rows.map(([k, v]) => <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_1fr]"><dt className="text-muted">{k}</dt><dd className="min-w-0 break-words whitespace-pre-line">{v}</dd></div>)}</dl>;

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const r = await getRequest((await params).id);
  if (!r) notFound();
  const [matches, events, emails] = await Promise.all([
    findMatches(r, r.id),
    query<{ id: string; type: string; body: string; name: string | null; created_at: Date }>("SELECT e.id, e.type, e.body, u.name, e.created_at FROM request_events e LEFT JOIN admin_users u ON u.id = e.actor_id WHERE e.request_id = $1 ORDER BY e.id DESC", [r.id]),
    query<{ id: string; kind: string; recipient: string; subject: string; body: string; status: string; error: string; created_at: Date }>("SELECT * FROM email_log WHERE request_id = $1 ORDER BY id DESC", [r.id]),
  ]);
  const admin = user.role === "admin";
  const next = allowedTransitions(r.status, user.role);
  const held = holdsBox.includes(r.status);
  const mailState: Record<string, string> = { sent: "Sent", recorded: "Recorded, not sent (SMTP not configured)", failed: "Failed" };
  return (
    <>
      <Link href="/admin" className="text-[0.9375rem] font-semibold underline underline-offset-4">All requests</Link>
      <div className="mt-4 flex flex-wrap items-center gap-4"><h1 className="text-3xl">{r.company_name}</h1><StatusBadge status={r.status} /></div>
      <p className="mt-2 text-muted">{r.reference} · Submitted {when(r.created_at)}{r.is_demo && " · Fictional demo record"}</p>
      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1fr_23rem]">
        <div className="min-w-0 space-y-6">
          {(r.flags.length > 0 || matches.length > 0) && (
            <section className="rounded-card bg-cream p-6">
              <h2 className="text-lg">Review hints</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">{r.flags.map((f) => <li key={f}>{flagLabels[f] ?? f}</li>)}</ul>
              {matches.length > 0 && <><h3 className="mt-4 font-semibold">Requests that look like the same business</h3><ul className="mt-2 space-y-2">{matches.map((m) => <li key={m.id} className="flex flex-wrap items-center gap-3"><Link href={`/admin/requests/${m.id}`} className="font-semibold underline underline-offset-4">{m.company_name}</Link><span>{m.email}</span><StatusBadge status={m.status} /></li>)}</ul></>}
            </section>
          )}
          <section className={card}><h2 className="text-lg">Samples requested</h2><table className="mt-3 w-full"><tbody className="divide-y divide-line">{r.items.map((i) => <tr key={i.product_slug}><td className="py-2.5">{i.product_name}</td><td className="py-2.5 text-right tabular-nums">{i.quantity}</td></tr>)}</tbody><tfoot><tr className="border-t-2 border-ink/20 font-semibold"><td className="py-2.5">Total pieces</td><td className="py-2.5 text-right tabular-nums">{r.total_quantity}</td></tr></tfoot></table></section>
          <section className={card}><h2 className="text-lg">Business</h2><Rows rows={[["Email", <a key="e" href={`mailto:${r.email}`} className="underline underline-offset-4">{r.email}</a>], ["Website", <a key="w" href={r.website} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">{r.website}</a>], ["Country", r.country], ["Business type", r.business_type], ["Looking for", r.purposes.join(", ")], ["Requirements", r.requirements || "Not provided"]]} /></section>
          <section className={card}><h2 className="text-lg">Delivery</h2><Rows rows={[["Contact", `${r.contact_name}, ${r.designation}`], ["Phone", r.phone], ["Address", `${r.address}\n${r.city}, ${r.region} ${r.postal_code}\n${r.delivery_country}`]]} /></section>
          <section className={card}>
            <h2 className="text-lg">Notes and history</h2>
            <ActionForm key={events[0]?.id} action={noteAction.bind(null, r.id)} submit="Add note" look="sage" className="mt-4 space-y-3"><TextArea label="Internal note" name="note" rows={3} maxLength={4000} /></ActionForm>
            <ol className="mt-6 divide-y divide-line border-t border-line">{events.map((e) => <li key={e.id} className="py-3.5"><p className={`whitespace-pre-line break-words ${e.type === "note" ? "font-medium" : ""}`}>{e.type === "note" && <span className="text-muted">Note: </span>}{e.body}</p><p className="mt-1 text-sm text-muted">{e.name ?? "Website"} · {when(e.created_at)}</p></li>)}</ol>
          </section>
          <section className={card}><h2 className="text-lg">Emails</h2>{emails.length ? emails.map((m) => <details key={m.id} className="border-b border-line py-3 last:border-0"><summary><span className="font-semibold">{m.subject}</span><span className="block text-sm text-muted">To {m.recipient} · {mailState[m.status]} · {when(m.created_at)}</span></summary>{m.error && <p className="mt-2 text-sm font-semibold text-danger">{m.error}</p>}<pre className="mt-3 overflow-x-auto rounded-lg bg-canvas p-4 font-sans text-sm whitespace-pre-wrap">{m.body}</pre></details>) : <p className="mt-3 text-muted">No emails yet.</p>}</section>
        </div>
        <div className="space-y-6">
          <section className={card}>
            <h2 className="text-lg">Verification checks</h2><p className="mt-1.5 text-sm text-muted">All three are needed before approval.</p>
            {held ? <ul className="mt-4 space-y-2">{allChecks.map((c) => <li key={c}>✓ {checkLabels[c]}</li>)}</ul> : <ActionForm action={checksAction.bind(null, r.id)} submit="Save checks" look="sage" className="mt-4 space-y-3.5">{allChecks.map((c) => <label key={`${c}${r.checks.includes(c)}`} className="flex cursor-pointer gap-3 leading-snug"><input type="checkbox" name={c} defaultChecked={r.checks.includes(c)} className="mt-0.5 size-5 shrink-0 accent-ink" />{checkLabels[c]}</label>)}</ActionForm>}
          </section>
          <section className={card}>
            <h2 className="text-lg">Status</h2>
            <div className="mt-4 space-y-3">{next.map((to, i) => <ActionForm key={`${r.status}-${to}`} action={statusAction.bind(null, r.id)} submit={undo[r.status]?.[to] ?? verbs[to]} look={i === 0 && !undo[r.status]?.[to] ? "primary" : "outline"} confirm={to === "rejected" ? "Reject this request?" : to === "dispatched" && r.status === "preparing" ? "Mark as dispatched and send the tracking email to the buyer?" : undefined}><input type="hidden" name="to" value={to} /></ActionForm>)}</div>
            {!admin && <p className="mt-4 text-sm text-muted">Reviewers can check details and add notes. Approval, rejection and dispatch need an admin.</p>}
          </section>
          {held && admin && (
            <section className={card}><h2 className="text-lg">Shipping</h2>
              <ActionForm action={shippingAction.bind(null, r.id)} submit="Save shipping details" look="sage" className="mt-4 space-y-4"><TextField label="Courier" name="courier" defaultValue={r.courier} /><TextField label="Tracking number" name="trackingNumber" defaultValue={r.tracking_number} /><TextField label="Tracking link" optional name="trackingUrl" type="url" defaultValue={r.tracking_url} placeholder="https://" /><TextArea label="Shipping notes" optional name="notes" rows={2} defaultValue={r.shipping_notes} /></ActionForm>
            </section>
          )}
          {admin && ["approved", "preparing", "dispatched"].includes(r.status) && (
            <section className={card}><h2 className="text-lg">Email the buyer</h2><ActionForm key={r.status} action={emailAction.bind(null, r.id)} submit={r.status === "dispatched" ? "Send tracking email again" : "Send approval email"} look="outline" className="mt-4" confirm={`Send this email to ${r.email}?`}><input type="hidden" name="kind" value={r.status === "dispatched" ? "dispatch" : "approval"} /></ActionForm></section>
          )}
        </div>
      </div>
    </>
  );
}
