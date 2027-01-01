"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
export function Tabs({ base, items }: { base: string; items: [string, string][] }) {
  const p = usePathname(), nav = useRef<HTMLElement>(null);
  useEffect(() => { const n = nav.current, on = n?.querySelector<HTMLElement>("[aria-current=page]"); if (n && on) n.scrollLeft = on.offsetLeft - n.offsetLeft - 24; }, [p]); // on a phone, the open tab is always in view
  return <nav ref={nav} aria-label="Lead steps" className="-mx-4 mt-4 flex gap-1 overflow-x-auto border-b border-line px-4 lg:mx-0 lg:px-0">{items.map(([h, t]) => { const on = p === base + h; return <Link key={h} href={base + h} aria-current={on ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center border-b-4 px-3 font-semibold ${on ? "border-sign text-sign" : "border-transparent text-soft"}`}>{t}</Link>; })}</nav>;
}
