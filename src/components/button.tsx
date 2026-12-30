import Link from "next/link";
import type { ComponentProps } from "react";

const base = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-2 text-center text-[0.9375rem] leading-snug font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50";
const looks = {
  primary: "bg-ink text-white hover:bg-ink-hover",
  sage: "bg-sage text-ink hover:bg-sage-deep",
  outline: "border border-ink/25 bg-white/70 text-ink hover:border-ink/60",
};
export type Look = keyof typeof looks;
export const buttonClass = (look: Look = "primary", extra = "") => `${base} ${looks[look]} ${extra}`;

export const ButtonLink = ({ look, className, ...p }: ComponentProps<typeof Link> & { look?: Look }) => <Link {...p} className={buttonClass(look, className)} />;
export const Button = ({ look, className, ...p }: ComponentProps<"button"> & { look?: Look }) => <button type="button" {...p} className={buttonClass(look, className)} />;
export const TextLink = ({ className = "", ...p }: ComponentProps<typeof Link>) => (
  <Link {...p} className={`font-semibold text-ink underline decoration-brown decoration-2 underline-offset-[6px] transition-colors hover:decoration-ink ${className}`} />
);
