"use client";
import { type ComponentProps, useId } from "react";
import { isDemo } from "@/config/site";
import { countries } from "@/data/countries";

type Wrap = { label: string; error?: string; hint?: React.ReactNode; optional?: boolean };
function useField({ error, hint }: Pick<Wrap, "error" | "hint">) {
  const id = useId();
  const described = [error && `${id}-e`, hint && `${id}-h`].filter(Boolean).join(" ") || undefined;
  return { id, aria: { id, "aria-invalid": error ? true : undefined, "aria-describedby": described } as const };
}
const Shell = ({ id, label, error, hint, optional, children }: Wrap & { id: string; children: React.ReactNode }) => (
  <div>
    <label htmlFor={id} className="mb-2 block font-semibold">{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
    {children}
    {hint && <p id={`${id}-h`} className="mt-2 text-sm leading-relaxed text-muted">{hint}</p>}
    {error && <p id={`${id}-e`} className="mt-2 text-sm font-semibold text-danger">{error}</p>}
  </div>
);

export function TextField({ label, error, hint, optional, ...p }: Wrap & ComponentProps<"input">) {
  const { id, aria } = useField({ error, hint });
  return <Shell {...{ id, label, error, hint, optional }}><input className="field" required={!optional} {...p} {...aria} /></Shell>;
}
export function TextArea({ label, error, hint, optional, ...p }: Wrap & ComponentProps<"textarea">) {
  const { id, aria } = useField({ error, hint });
  return <Shell {...{ id, label, error, hint, optional }}><textarea rows={5} className="field" required={!optional} {...p} {...aria} /></Shell>;
}
export function SelectField({ label, error, hint, optional, options, placeholder, ...p }: Wrap & { options: readonly string[]; placeholder: string } & ComponentProps<"select">) {
  const { id, aria } = useField({ error, hint });
  return <Shell {...{ id, label, error, hint, optional }}><select className="field" required={!optional} {...p} {...aria}><option value="">{placeholder}</option>{options.map((o) => <option key={o}>{o}</option>)}</select></Shell>;
}
export const CountryField = (p: Omit<ComponentProps<typeof SelectField>, "options" | "placeholder">) => <SelectField autoComplete="country-name" {...p} options={countries} placeholder="Select a country" />;

export function CheckField({ label, error, ...p }: { label: React.ReactNode; error?: string } & Omit<ComponentProps<"input">, "type">) {
  const id = useId();
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3.5 leading-relaxed">
        <input type="checkbox" className="mt-1 size-5 shrink-0 accent-ink" aria-invalid={error ? true : undefined} aria-describedby={error ? id : undefined} {...p} />
        <span>{label}</span>
      </label>
      {error && <p id={id} className="mt-2 ml-8 text-sm font-semibold text-danger">{error}</p>}
    </div>
  );
}

/** Hidden from people and assistive technology; simple bots fill it in. */
export const Honeypot = (p: ComponentProps<"input">) => (
  <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden"><label>Leave this empty<input name="nickname" tabIndex={-1} autoComplete="off" {...p} /></label></div>
);

export async function postForm(url: string, body: unknown): Promise<{ ok: boolean; message?: string; errors?: Record<string, string> }> {
  if (isDemo) return { ok: true }; // nothing leaves the browser
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return await res.json();
  } catch {
    return { ok: false, message: "We couldn't reach the server. Check your connection and try again. Your answers are still here." };
  }
}

/** crypto.randomUUID needs HTTPS or localhost, so build one from getRandomValues. */
export function newKey(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join("");
}
