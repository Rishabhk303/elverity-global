"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isDemo, sampleRules } from "@/config/site";
import { availableCategories, getProduct, productImage, productsIn } from "@/data/catalogue";
import { isFreeEmail } from "@/lib/business";
import { businessStep, businessTypes, confirmStep, deliveryStep, type FieldErrors, fieldErrors, productStep, purposes, requirementStep } from "@/lib/schemas";
import { Button } from "./button";
import { DemoDone } from "./demo";
import { CheckField, CountryField, Honeypot, newKey, postForm, SelectField, TextArea, TextField } from "./fields";
import { type BoxItem, box, totalPieces, useSampleBox } from "./sample-box-store";

const steps = [
  { title: "Business information", schema: businessStep },
  { title: "Product selection", schema: productStep },
  { title: "Delivery information", schema: deliveryStep },
  { title: "Business requirement", schema: requirementStep },
  { title: "Confirmation", schema: confirmStep },
];
const blank = {
  companyName: "", email: "", website: "", country: "", businessType: "",
  contactName: "", designation: "", address: "", city: "", region: "", postalCode: "", deliveryCountry: "", phone: "",
  purposes: [] as string[], requirements: "", confirmBusiness: false, confirmTerms: false, nickname: "",
};
type Form = typeof blank;

function Meter({ items }: { items: BoxItem[] }) {
  const total = totalPieces(items);
  const over = total > sampleRules.maxPieces;
  return (
    <div>
      <p aria-live="polite" className="flex items-baseline justify-between gap-4"><span className="font-semibold">Total samples</span><span className={over ? "font-semibold text-danger" : ""}><strong className="text-2xl tabular-nums">{total}</strong> of {sampleRules.maxPieces} pieces</span></p>
      <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10"><div className={`h-full rounded-full transition-[width] duration-300 ${over ? "bg-danger" : "bg-ink"}`} style={{ width: `${Math.min(100, (total / sampleRules.maxPieces) * 100)}%` }} /></div>
      {over && <p className="mt-2 text-sm font-semibold text-danger">{total - sampleRules.maxPieces} over the limit. Reduce a quantity.</p>}
    </div>
  );
}

function Quantity({ item }: { item: BoxItem }) {
  const name = getProduct(item.slug)!.name;
  const set = (n: number) => box.setQuantity(item.slug, Math.max(0, Math.min(999, n || 0)));
  const btn = "grid size-11 place-items-center text-xl hover:bg-sage disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <div className="inline-flex items-center overflow-hidden rounded-lg border border-field bg-white">
      <button type="button" className={btn} disabled={item.quantity <= 1} aria-label={`Fewer ${name}`} onClick={() => set(item.quantity - 1)}>−</button>
      <input inputMode="numeric" aria-label={`Quantity of ${name}`} value={item.quantity || ""} onChange={(e) => set(parseInt(e.target.value.replace(/\D/g, ""), 10))} className="h-11 w-14 text-center font-semibold tabular-nums" />
      <button type="button" className={btn} disabled={item.quantity >= sampleRules.maxPieces} aria-label={`More ${name}`} onClick={() => set(item.quantity + 1)}>+</button>
    </div>
  );
}

function ProductPicker({ items, focusCategory }: { items: BoxItem[]; focusCategory?: string }) {
  const full = items.length >= sampleRules.maxProducts;
  const cats = [...availableCategories].sort((a, b) => Number(b.slug === focusCategory) - Number(a.slug === focusCategory));
  return (
    <div className="space-y-9">
      <p aria-live="polite" className="text-lg text-muted">{items.length} of {sampleRules.maxProducts} products selected.{full && " Remove one to choose another."}</p>
      {cats.map((c) => (
        <fieldset key={c.slug}>
          <legend className="mb-3 text-lg font-semibold">{c.name}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {productsIn(c.slug).filter((p) => p.sampleAvailable).map((p) => {
              const item = items.find((i) => i.slug === p.slug);
              const off = !item && full;
              return (
                <div key={p.slug} className={`rounded-xl border p-3 transition-colors ${item ? "border-ink bg-sage/50" : "border-line bg-white"} ${off ? "opacity-55" : ""}`}>
                  <label className={`flex items-center gap-3.5 ${off ? "cursor-not-allowed" : "cursor-pointer"}`}>
                    <Image src={productImage(p.slug)} alt="" width={64} height={64} className="size-16 rounded-lg object-cover" />
                    <span className="flex-1 leading-snug font-medium">{p.name}</span>
                    <input type="checkbox" className="mr-1 size-5 accent-ink" checked={!!item} disabled={off} onChange={() => (item ? box.remove(p.slug) : box.add(p.slug))} />
                  </label>
                  {item && <div className="mt-3 flex items-center justify-between gap-3 border-t border-ink/15 pt-3"><span className="text-sm">Pieces</span><Quantity item={item} /></div>}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export function SampleForm({ focusCategory }: { focusCategory?: string }) {
  const items = useSampleBox();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(blank);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<{ state: "idle" | "sending" | "done"; message?: string }>({ state: "idle" });
  const key = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    document.getElementById("request")?.scrollIntoView();
  }, [step, status.state]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors(({ [k]: _, ...rest }) => rest);
  };
  const bind = (k: { [K in keyof Form]: Form[K] extends string ? K : never }[keyof Form]) => ({ name: k, value: f[k], error: errors[k], onChange: (e: { target: { value: string } }) => set(k, e.target.value) });
  const values = { ...f, items };
  const go = (n: number) => { moved.current = true; setErrors({}); setStatus({ state: "idle" }); setStep(n); };
  const showErrors = (e: FieldErrors) => {
    setErrors(e);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('#request [aria-invalid="true"]')?.focus());
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status.state === "sending") return;
    const check = steps[step].schema.safeParse(values);
    if (!check.success) return showErrors(fieldErrors(check.error));
    if (step < steps.length - 1) {
      if (step === 0 && !f.deliveryCountry) set("deliveryCountry", f.country);
      return go(step + 1);
    }
    // Recheck everything: the box can change in another tab after its step was passed.
    for (const [n, s] of steps.entries()) {
      const r = s.schema.safeParse(values);
      if (!r.success) { go(n); return showErrors(fieldErrors(r.error)); }
    }
    setStatus({ state: "sending" });
    key.current ||= newKey();
    const res = await postForm("/api/sample-requests", { ...values, submissionKey: key.current });
    if (res.ok) { moved.current = true; box.clear(); setStatus({ state: "done" }); return; }
    if (res.errors) {
      const n = steps.findIndex((s) => Object.keys(res.errors!).some((k) => k in s.schema.shape));
      if (n >= 0) { go(n); showErrors(res.errors); }
    }
    setStatus({ state: "idle", message: res.message });
  }

  if (status.state === "done" && isDemo) return <DemoDone ref={heading} />;
  if (status.state === "done") {
    return (
      <div className="rounded-card border border-line bg-sage/60 p-8 sm:p-14">
        <h2 ref={heading} tabIndex={-1} className="h-section outline-none">Request received</h2>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed">Thank you for your interest. Our team will review your business details and sample requirements. Eligible requests will be contacted with confirmation and dispatch information.</p>
        <p className="mt-6 inline-block rounded-full bg-white px-4 py-2 font-semibold">Status: Pending Verification</p>
      </div>
    );
  }

  const last = step === steps.length - 1;
  const domain = f.email.split("@")[1]?.toLowerCase().trim() ?? "";
  const grid = "grid gap-6 sm:grid-cols-2";
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:gap-12">
      <form onSubmit={submit} noValidate className="relative rounded-card border border-line bg-white p-5 shadow-card sm:p-10">
        <ol aria-label="Progress" className="flex gap-1.5">
          {steps.map((s, i) => <li key={s.title} aria-current={i === step ? "step" : undefined} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-ink" : "bg-ink/10"}`}><span className="sr-only">{s.title}{i < step ? ", completed" : ""}</span></li>)}
        </ol>
        <p className="mt-5 text-muted">Step {step + 1} of {steps.length}</p>
        <h2 ref={heading} tabIndex={-1} className="mt-1 text-[1.75rem] outline-none">{steps[step].title}</h2>
        <div className="mt-8">
          {step === 0 && (
            <div className={grid}>
              <TextField label="Company name" autoComplete="organization" {...bind("companyName")} />
              <TextField label="Official business email address" type="email" autoComplete="email" {...bind("email")} hint={isFreeEmail(domain) ? "This looks like a personal email service. You can still apply, but we may ask for more proof of your business. A company address is quicker to verify." : undefined} />
              <TextField label="Company website" inputMode="url" autoComplete="url" placeholder="company.com" {...bind("website")} />
              <CountryField label="Country" {...bind("country")} />
              <SelectField label="Business type" options={businessTypes} placeholder="Select a business type" {...bind("businessType")} />
            </div>
          )}
          {step === 1 && (<><ProductPicker items={items} focusCategory={focusCategory} /><div className="mt-9 rounded-xl bg-mist p-5"><Meter items={items} /></div>{errors.items && <p role="alert" className="mt-4 font-semibold text-danger">{errors.items}</p>}</>)}
          {step === 2 && (
            <div className={grid}>
              <TextField label="Contact person's full name" autoComplete="name" {...bind("contactName")} />
              <TextField label="Designation" autoComplete="organization-title" placeholder="Procurement Manager" {...bind("designation")} />
              <div className="sm:col-span-2"><TextField label="Business delivery address" autoComplete="street-address" hint="A business address. We can't send boxes to homes or PO boxes." {...bind("address")} /></div>
              <TextField label="City" autoComplete="address-level2" {...bind("city")} />
              <TextField label="State or region" autoComplete="address-level1" {...bind("region")} />
              <TextField label="Postal code" autoComplete="postal-code" hint="Enter “none” if your country doesn't use them." {...bind("postalCode")} />
              <CountryField label="Country" {...bind("deliveryCountry")} />
              <TextField label="Business phone number" type="tel" autoComplete="tel" placeholder="+44 20 7946 0000" hint="Include the country code." {...bind("phone")} />
            </div>
          )}
          {step === 3 && (
            <div className="space-y-9">
              <fieldset aria-describedby={errors.purposes ? "purposes-e" : undefined}>
                <legend className="mb-4 font-semibold">What are you looking for? <span className="font-normal text-muted">Select all that apply.</span></legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {purposes.map((p) => <div key={p} className={`rounded-xl border p-4 ${f.purposes.includes(p) ? "border-ink bg-sage/50" : "border-line"}`}><CheckField label={p} aria-invalid={errors.purposes ? true : undefined} checked={f.purposes.includes(p)} onChange={(e) => set("purposes", e.target.checked ? [...f.purposes, p] : f.purposes.filter((x) => x !== p))} /></div>)}
                </div>
                {errors.purposes && <p id="purposes-e" className="mt-3 text-sm font-semibold text-danger">{errors.purposes}</p>}
              </fieldset>
              <TextArea label="Tell us about your packaging requirements" optional maxLength={2000} hint="Useful details: sizes, expected volumes, printing, required standards and timing." {...bind("requirements")} />
            </div>
          )}
          {last && (
            <div className="space-y-8">
              <dl className="divide-y divide-line border-y border-line">
                {([["Business", `${f.companyName}, ${f.country}`, 0], ["Samples", items.map((i) => `${getProduct(i.slug)!.name} × ${i.quantity}`).join(", ") || "None selected", 1], ["Deliver to", `${f.contactName}, ${f.address}, ${f.city}, ${f.region} ${f.postalCode}, ${f.deliveryCountry}`, 2], ["Looking for", f.purposes.join(", "), 3]] as const).map(([k, v, n]) => (
                  <div key={k} className="grid grid-cols-[1fr_auto] gap-x-4 py-4 sm:grid-cols-[8rem_1fr_auto]"><dt className="text-muted">{k}</dt><dd className="row-start-2 min-w-0 break-words sm:row-start-auto">{v}</dd><dd><button type="button" onClick={() => go(n)} className="font-semibold underline decoration-brown underline-offset-4">Edit<span className="sr-only"> {k.toLowerCase()}</span></button></dd></div>
                ))}
              </dl>
              <CheckField checked={f.confirmBusiness} error={errors.confirmBusiness} onChange={(e) => set("confirmBusiness", e.target.checked)} label="I confirm that the information provided relates to a genuine business and that the sample request is for business evaluation." />
              <CheckField checked={f.confirmTerms} error={errors.confirmTerms} onChange={(e) => set("confirmTerms", e.target.checked)} label={<>I agree to the <Link href="/sample-terms" target="_blank" className="font-semibold underline underline-offset-4">Sample Programme Terms</Link> and <Link href="/privacy" target="_blank" className="font-semibold underline underline-offset-4">Privacy Policy</Link>.</>} />
              <Honeypot value={f.nickname} onChange={(e) => set("nickname", e.target.value)} />
            </div>
          )}
        </div>
        {status.message && <p role="alert" className="mt-8 rounded-xl border border-danger/40 bg-danger/5 p-4 font-semibold text-danger">{status.message}</p>}
        <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-line pt-7">
          {step > 0 ? <Button look="outline" onClick={() => go(step - 1)}>Back</Button> : <span />}
          <Button type="submit" disabled={status.state === "sending"}>{last ? (status.state === "sending" ? "Submitting…" : "Submit Sample Request") : "Continue"}</Button>
        </div>
      </form>
      <aside aria-label="Your sample box" className="self-start rounded-card bg-mist p-6 lg:sticky lg:top-28">
        <h2 className="text-xl">Your sample box</h2>
        {items.length ? (
          <ul className="mt-5 space-y-4">{items.map((i) => { const p = getProduct(i.slug)!; return (
            <li key={i.slug} className="flex items-center gap-3.5"><Image src={productImage(p.slug)} alt="" width={56} height={56} className="size-14 rounded-lg object-cover" /><span className="flex-1 leading-snug"><span className="block font-medium">{p.name}</span><span className="text-sm text-soft">{i.quantity} pieces</span></span><button type="button" aria-label={`Remove ${p.name}`} onClick={() => box.remove(i.slug)} className="grid size-10 place-items-center rounded-full text-lg hover:bg-white">×</button></li>
          ); })}</ul>
        ) : <p className="mt-3 leading-relaxed text-soft">Nothing selected yet. You choose products in step 2, or add them from any product page.</p>}
        <div className="mt-6 border-t border-ink/15 pt-5"><Meter items={items} /></div>
      </aside>
    </div>
  );
}
