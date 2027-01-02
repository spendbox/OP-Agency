"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
const SMALL = "(max-width: 63.99rem)";
/** A section that starts folded on a phone, so the page stays short. On a computer it starts as `open` says; with `phone` it has no folding there at all. */
export function Fold({ title, side, phone, open = true, className = "card", children }: { title: React.ReactNode; side?: React.ReactNode; phone?: boolean; open?: boolean; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => { const e = box.current; if (!e) return; if (window.matchMedia(SMALL).matches) e.open = false; e.dataset.ready = ""; }, []);
  return <details ref={box} data-fold className={className} open={open}><summary className={`flex min-h-11 items-center justify-between gap-3 ${phone ? "lg:hidden" : ""}`}><h2 className="text-xl">{title}</h2>{side}</summary>{children}</details>;
}
/** A row that slides sideways on a phone and always shows the chosen item. */
export function Strip({ children, ...p }: React.ComponentProps<"nav">) {
  const nav = useRef<HTMLElement>(null), path = usePathname();
  useEffect(() => { const n = nav.current, on = n?.querySelector<HTMLElement>("[aria-current]"); if (n && on) n.scrollLeft += on.getBoundingClientRect().left - n.getBoundingClientRect().left - 24; }, [path, children]);
  return <nav ref={nav} {...p}>{children}</nav>;
}
/** True on a computer. False on a phone, where opening the keyboard by itself would hide the script. */
export function useWide() { const [wide, set] = useState(false); useEffect(() => set(!window.matchMedia(SMALL).matches), []); return wide; }
