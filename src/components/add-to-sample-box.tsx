"use client";
import { sampleRules } from "@/config/site";
import { Button, TextLink, type Look } from "./button";
import { box, useSampleBox } from "./sample-box-store";

export function AddToSampleBox({ slug, name, look = "sage", className = "" }: { slug: string; name: string; look?: Look; className?: string }) {
  const items = useSampleBox();
  const added = items.some((i) => i.slug === slug);
  const full = !added && items.length >= sampleRules.maxProducts;
  return (
    <div className={className}>
      <Button look={added ? "outline" : look} className="w-full" disabled={full} aria-pressed={added} aria-label={added ? `Remove ${name} from sample box` : `Add ${name} to sample box`} onClick={() => (added ? box.remove(slug) : box.add(slug))}>
        {added ? "In your sample box ✓" : "Add to Sample Box"}
      </Button>
      <p aria-live="polite" className="text-sm text-muted">
        {full && <span className="mt-2 block">Your box already has {sampleRules.maxProducts} products. <TextLink href="/free-samples#request">Edit your box</TextLink></span>}
      </p>
    </div>
  );
}
