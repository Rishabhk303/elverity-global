"use client";
import { Button } from "@/components/button";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (<main className="wrap py-28"><h1 className="h-display">This page didn&apos;t load</h1><p className="lead mt-5">Something went wrong on our side. Try again in a moment.</p><Button className="mt-8" onClick={reset}>Try again</Button></main>);
}
