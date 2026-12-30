"use client";
import { startTransition, useActionState } from "react";
import type { Result } from "@/app/admin/actions";
import { Button, type Look } from "./button";

type Action = (prev: Result, f: FormData) => Promise<Result>;
/** Form wrapper that shows the action's outcome beside the button. */
export function ActionForm({ action, submit, look = "primary", children, className = "", confirm }: { action: Action; submit: string; look?: Look; children?: React.ReactNode; className?: string; confirm?: string }) {
  const [result, run, pending] = useActionState(action, null);
  return (
    <form action={run} className={className} onSubmit={(e) => {
      // Submitting by hand keeps what was typed if the server returns a problem; React resets the form otherwise.
      e.preventDefault();
      if (confirm && !window.confirm(confirm)) return;
      const data = new FormData(e.currentTarget);
      startTransition(() => run(data));
    }}>
      {children}
      <Button type="submit" look={look} disabled={pending} className="min-h-11 w-full px-5">{pending ? "Saving…" : submit}</Button>
      <p role="status" className={`text-sm font-semibold ${result?.error ? "text-danger" : ""}`}>{result && <span className="mt-2 block">{result.error ?? result.ok}</span>}</p>
    </form>
  );
}
