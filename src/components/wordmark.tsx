import { site } from "@/config/site";

/** Typographic wordmark. Reads the name from config/site.ts. */
export const Wordmark = ({ className = "" }: { className?: string }) => (
  <span className={`inline-flex flex-col leading-none ${className}`}>
    <span className="text-[1.375rem] font-bold tracking-[0.13em] uppercase">{site.brand}</span>
    <span className="mt-1.5 flex items-center gap-2.5" >
      <span aria-hidden className="h-0.5 flex-1 bg-brown" />
      <span className="mr-[-0.42em] text-[0.625rem] font-semibold tracking-[0.42em] uppercase">{site.suffix}</span>
    </span>
  </span>
);
