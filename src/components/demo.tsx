import type { Ref } from "react";
import { isDemo, isTest } from "@/config/site";

export const DemoBanner = () =>
  (isDemo || isTest) && (
    <p className="bg-ink px-5 py-2.5 text-center text-sm text-white">
      {isDemo ? "Demo website. Forms don't send or save anything." : "Test website. Forms save what you enter so our team can try them. No samples will be sent."}
    </p>
  );

export const DemoDone = ({ ref }: { ref: Ref<HTMLHeadingElement> }) => (
  <div className="rounded-card bg-sage/60 p-8 sm:p-14">
    <h2 ref={ref} tabIndex={-1} className="h-section outline-none">This is a demo</h2>
    <p className="mt-5 max-w-2xl text-lg leading-relaxed">Nothing was sent or saved. On the finished website, your details would now go to the team for review.</p>
  </div>
);
