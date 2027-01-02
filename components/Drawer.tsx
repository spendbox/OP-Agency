"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "./Logo";
/** The phone menu: three lines that open a panel from the right. */
export function Drawer({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDialogElement>(null), path = usePathname(), close = () => box.current?.close();
  useEffect(close, [path]);
  return <><button type="button" aria-label="Menu" aria-haspopup="dialog" onClick={() => box.current?.showModal()} className={`-mr-2.5 flex size-11 items-center justify-center rounded-lg text-ink ${className}`}><svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
    <dialog ref={box} aria-label="Menu" className="drawer" onClick={(e) => { const t = e.target as Element; if (t === box.current || t.closest("a")) close(); }}><div className="flex min-h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-line pr-1.5 pl-4"><Logo /><button type="button" aria-label="Close menu" onClick={close} className="flex size-11 items-center justify-center rounded-lg"><svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>{children}</div></dialog></>;
}
