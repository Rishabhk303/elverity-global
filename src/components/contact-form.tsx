"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isDemo } from "@/config/site";
import { getProduct } from "@/data/catalogue";
import { enquiryFields, enquirySubjects, type FieldErrors, fieldErrors } from "@/lib/schemas";
import { Button } from "./button";
import { DemoDone } from "./demo";
import { CountryField, Honeypot, newKey, postForm, SelectField, TextArea, TextField } from "./fields";

export function ContactForm({ productSlug, subject }: { productSlug: string; subject: string }) {
  const product = getProduct(productSlug);
  const [f, setF] = useState({ name: "", company: "", email: "", country: "", subject, message: "", nickname: "", productSlug: product?.slug ?? "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [message, setMessage] = useState("");
  const key = useRef("");
  const done = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (state === "done") done.current?.focus(); }, [state]);
  const bind = (k: keyof typeof f) => ({ name: k, value: f[k], error: errors[k], onChange: (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrors(({ [k]: _, ...r }) => r); } });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    const form = e.currentTarget;
    const show = (er: FieldErrors) => { setErrors(er); requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); };
    const check = enquiryFields.safeParse(f);
    if (!check.success) return show(fieldErrors(check.error));
    setState("sending"); setMessage("");
    key.current ||= newKey();
    const res = await postForm("/api/enquiries", { ...f, submissionKey: key.current });
    if (res.ok) return setState("done");
    setState("idle"); setMessage(res.message ?? ""); if (res.errors) show(res.errors);
  }
  if (state === "done" && isDemo) return <DemoDone ref={done} />;
  if (state === "done") return <div className="rounded-card bg-sage/60 p-8 sm:p-12"><h2 ref={done} tabIndex={-1} className="h-section outline-none">Enquiry received</h2><p className="mt-4 text-lg leading-relaxed">Thank you, {f.name}. Our team will review your message and reply to {f.email}.</p></div>;
  return (
    <form onSubmit={submit} noValidate className="relative rounded-card border border-line bg-white p-5 shadow-card sm:p-10">
      {product && f.productSlug && <p className="mb-7 flex items-center justify-between gap-4 rounded-xl bg-mist px-5 py-3.5"><span>About: <strong>{product.name}</strong></span><button type="button" className="text-sm font-semibold underline underline-offset-4" onClick={() => setF((x) => ({ ...x, productSlug: "" }))}>Remove</button></p>}
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label="Name" autoComplete="name" {...bind("name")} />
        <TextField label="Company" autoComplete="organization" {...bind("company")} />
        <TextField label="Official business email" type="email" autoComplete="email" {...bind("email")} />
        <CountryField label="Country" {...bind("country")} />
        <div className="sm:col-span-2"><SelectField label="Subject" options={enquirySubjects} placeholder="Select a subject" {...bind("subject")} /></div>
        <div className="sm:col-span-2"><TextArea label="Message" rows={6} maxLength={4000} hint="Product, size, estimated quantity, destination and timing help us give a useful reply." {...bind("message")} /></div>
      </div>
      <Honeypot {...{ value: f.nickname, onChange: (e) => setF((x) => ({ ...x, nickname: e.target.value })) }} />
      {message && <p role="alert" className="mt-6 rounded-xl border border-danger/40 bg-danger/5 p-4 font-semibold text-danger">{message}</p>}
      <Button type="submit" disabled={state === "sending"} className="mt-8 w-full sm:w-auto">{state === "sending" ? "Sending…" : "Discuss Your Procurement Requirements"}</Button>
      <p className="mt-5 text-sm leading-relaxed text-muted">We use these details to answer your enquiry. See our <Link href="/privacy" className="underline underline-offset-4">Privacy Policy</Link>.</p>
    </form>
  );
}
