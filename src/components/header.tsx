"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { ButtonLink } from "./button";
import { useSampleBox } from "./sample-box-store";
import { Wordmark } from "./wordmark";

const nav = [["Home", "/"], ["Products", "/products"], ["Our Approach", "/our-approach"], ["About Us", "/about"], ["Contact", "/contact"]] as const;

const Count = ({ n }: { n: number }) => (n ? <span className="grid size-5 place-items-center rounded-full bg-sage text-xs font-bold text-ink"><span className="sr-only">Products in your box: </span>{n}</span> : null);

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const count = useSampleBox().length;
  useEffect(() => {
    const on = () => setScrolled(scrollY > 600);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded-full bg-ink px-5 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur">
        <div className="wrap flex h-20 items-center justify-between gap-6">
          <Link href="/" aria-label={`${site.name} home`} className="shrink-0"><Wordmark /></Link>
          <nav aria-label="Main" className="hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-8">
            {nav.map(([label, href]) => (
              <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className="border-b-2 border-transparent py-2 text-[0.9375rem] font-medium transition-colors hover:border-line aria-[current]:border-brown">{label}</Link>
            ))}
            <ButtonLink href="/free-samples">Request Free Samples <Count n={count} /></ButtonLink>
          </nav>
          <button type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)} className="-mr-2 grid size-12 place-items-center lg:hidden">
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <svg aria-hidden width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 8h18M3 16h18" />}</svg>
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Main" className="wrap border-t border-line pt-2 pb-6 lg:hidden">
            {nav.map(([label, href]) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className="block border-b border-line py-4 text-lg font-medium aria-[current]:font-bold">{label}</Link>)}
            <ButtonLink href="/free-samples" className="mt-6 w-full">Request Free Samples <Count n={count} /></ButtonLink>
          </nav>
        )}
      </header>
      {/* On desktop the sticky header keeps this action in view; small screens get a floating one after scrolling. */}
      {scrolled && !open && path !== "/free-samples" && (
        <ButtonLink href="/free-samples" className="fixed right-4 bottom-4 z-30 shadow-card lg:hidden">Request Free Samples <Count n={count} /></ButtonLink>
      )}
    </>
  );
}
