"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Strip } from "./Phone";
export function Tabs({ base, items }: { base: string; items: [string, string][] }) {
  const p = usePathname();
  return <Strip aria-label="Lead steps" className="tabs -mx-4 mt-3 flex gap-1 overflow-x-auto border-b border-line px-4 lg:mx-0 lg:mt-4 lg:px-0">{items.map(([h, t]) => { const on = p === base + h; return <Link key={h} href={base + h} aria-current={on ? "page" : undefined} className={`flex min-h-12 shrink-0 items-center border-b-4 px-3 font-semibold ${on ? "border-sign text-sign" : "border-transparent text-soft"}`}>{t}</Link>; })}</Strip>;
}
