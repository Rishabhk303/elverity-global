import Link from "next/link";
import { site } from "@/config/site";
import { availableCategories } from "@/data/catalogue";
import { ContactValue, contactRows } from "./contact-details";
import { Wordmark } from "./wordmark";

const col = "space-y-3 text-[0.9375rem]";
const a = "text-soft transition-colors hover:text-ink hover:underline underline-offset-4";
export function Footer() {
  return (
    <footer className="border-t border-line bg-white pb-24 lg:pb-0">
      <div className="wrap grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        <div>
          <Wordmark />
          <p className="mt-6 max-w-sm leading-relaxed text-muted">{site.description}</p>
        </div>
        <nav aria-label="Product categories" className={col}>
          <h2 className="text-base">Products</h2>
          <ul className={col}>{availableCategories.map((c) => <li key={c.slug}><Link className={a} href={`/products/${c.slug}`}>{c.name}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Company" className={col}>
          <h2 className="text-base">Company</h2>
          <ul className={col}>{[["Free Sample Box", "/free-samples"], ["Our Sourcing Approach", "/our-approach"], ["About Us", "/about"], ["Contact Us", "/contact"]].map(([l, h]) => <li key={h}><Link className={a} href={h}>{l}</Link></li>)}</ul>
        </nav>
        <div className={col}>
          <h2 className="text-base">Contact</h2>
          <ul className={col}>{contactRows.map((r) => <li key={r.label}><ContactValue row={r} /></li>)}</ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-col gap-4 py-6 text-sm text-muted md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. Product images are illustrative renders.</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">{[["Privacy Policy", "/privacy"], ["Terms and Conditions", "/terms"], ["Sample Programme Terms", "/sample-terms"]].map(([l, h]) => <li key={h}><Link className="hover:text-ink hover:underline underline-offset-4" href={h}>{l}</Link></li>)}</ul>
        </div>
      </div>
    </footer>
  );
}
