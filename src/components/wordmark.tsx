import { site } from "@/config/site";

/** The logo. An SVG needs no resizing, so this skips next/image. */
export const Wordmark = ({ className = "" }: { className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src="/images/logo.svg" alt={site.name} width={208} height={40} className={`h-9 w-auto xl:h-10 ${className}`} />
);
