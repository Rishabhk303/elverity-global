"use client";
import { useSyncExternalStore } from "react";
import { sampleRules } from "@/config/site";
import { getProduct } from "@/data/catalogue";

/** The buyer's product selection, kept in their own browser. Holds no personal data. */
export type BoxItem = { slug: string; quantity: number };
const KEY = "sample-box";
const EMPTY: BoxItem[] = [];
let cache: BoxItem[] | null = null;
const listeners = new Set<() => void>();

function read(): BoxItem[] {
  if (cache) return cache;
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(v) ? v.filter((i): i is BoxItem => typeof i?.slug === "string" && Number.isInteger(i.quantity) && i.quantity >= 0 && i.quantity <= 999 && !!getProduct(i.slug)?.sampleAvailable).slice(0, sampleRules.maxProducts) : [];
  } catch { cache = []; }
  return cache;
}
function write(items: BoxItem[]) {
  cache = items;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private browsing: keep it in memory */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
  listeners.add(l); window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
};

export const useSampleBox = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const totalPieces = (items: BoxItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const box = {
  add(slug: string) {
    const items = read();
    if (items.length >= sampleRules.maxProducts || items.some((i) => i.slug === slug)) return;
    const room = sampleRules.maxPieces - totalPieces(items);
    write([...items, { slug, quantity: Math.max(0, Math.min(sampleRules.defaultQuantity, room)) }]);
  },
  remove: (slug: string) => write(read().filter((i) => i.slug !== slug)),
  setQuantity: (slug: string, quantity: number) => write(read().map((i) => (i.slug === slug ? { ...i, quantity } : i))),
  clear: () => write([]),
};
