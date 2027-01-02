"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { getFile, hold } from "@/lib/busy";
/** Marks the link or search button that was pressed until its page opens, or its file is ready. */
export function LinkWatch() {
  const path = usePathname(), q = useSearchParams().toString(), off = useRef<(() => void) | null>(null);
  useEffect(() => { off.current?.(); off.current = null; }, [path, q]);
  useEffect(() => {
    const end = () => { off.current?.(); off.current = null; }, start = (el: Element | null) => { end(); const done = hold(el); off.current = done; setTimeout(done, 20000); };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a"); if (!a?.href || a.target || a.download || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const u = new URL(a.href); if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      if (/\/(pdf|sheet)(\/|$)/.test(u.pathname)) { if (e.defaultPrevented) return; e.preventDefault(); if (a.hasAttribute("data-load")) return; const done = hold(a); getFile(u.href).catch(() => location.assign(u.href)).finally(done); return; }
      start(a);
    };
    const submit = (e: SubmitEvent) => { const f = e.target as HTMLFormElement; if (f.method === "get" && !e.defaultPrevented) start(e.submitter); };
    document.addEventListener("click", click); document.addEventListener("submit", submit); window.addEventListener("pageshow", end);
    return () => { end(); document.removeEventListener("click", click); document.removeEventListener("submit", submit); window.removeEventListener("pageshow", end); };
  }, []);
  return null;
}
