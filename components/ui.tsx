"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { hold } from "@/lib/busy";
import type { Result } from "@/app/actions/leads";

/** Runs one server action at a time, so a double click can't do things twice. */
export function useAct() {
  const [busy, start] = useTransition(), [res, setRes] = useState<Result | null>(null), lock = useRef(false), off = useRef<(() => void) | null>(null), end = () => { off.current?.(); off.current = null; };
  useEffect(() => { if (!busy) end(); }, [busy]); useEffect(() => end, []);
  const run = useCallback((fn: () => Promise<Result | void>, after?: (r: Result) => void) => {
    if (lock.current) return; lock.current = true; setRes(null); off.current?.(); off.current = hold();
    start(async () => {
      try { const r = await fn(); if (r) { setRes(r); after?.(r); } }
      catch (e) { if (String((e as { digest?: string })?.digest ?? "").startsWith("NEXT_REDIRECT")) throw e; const r = { ok: false as const, message: "No connection, or something went wrong. Please try again." }; setRes(r); after?.(r); }
      finally { lock.current = false; }
    });
  }, []);
  return { busy, res, run };
}
export function Msg({ res }: { res: Result | null }) { return res?.message ? <p role={res.ok ? "status" : "alert"} className={`text-sm ${res.ok ? "good font-semibold" : "oops"}`}>{res.message}</p> : null; }

/** One button for one action, with an optional "are you sure". */
export function Act({ fn, children, className = "btn btn-quiet", confirm: ask }: { fn: () => Promise<Result | void>; children: React.ReactNode; className?: string; confirm?: string }) {
  const { busy, res, run } = useAct();
  return <span className="inline-flex flex-col gap-1"><button type="button" className={className} disabled={busy} onClick={() => { if (!ask || window.confirm(ask)) run(fn); }}>{busy ? "Working…" : children}</button>{res && !res.ok && <Msg res={res} />}</span>;
}
/** A form with one save button and a clear message. Keeps what was typed if saving fails. */
export function Form({ action, children, button = "Save", className = "space-y-4", quiet }: { action: (p: Result | null, f: FormData) => Promise<Result>; children: React.ReactNode; button?: string; className?: string; quiet?: boolean }) {
  const [res, setRes] = useState<Result | null>(null), { busy, run, res: err } = useAct();
  return <form className={className} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setRes(null); run(() => action(null, f), setRes); }}>{children}<div className="flex flex-wrap items-center gap-3"><button className={quiet ? "btn btn-quiet" : "btn"} disabled={busy}>{busy ? "Saving…" : button}</button><Msg res={res ?? err} /></div></form>;
}

/** Saves as you type. Waits for a short pause, never overlaps, and retries what changed meanwhile. */
export function useAutosave<T>(value: T, save: (v: T) => Promise<Result>) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle"), [message, setMessage] = useState("");
  const last = useRef(JSON.stringify(value)), cur = useRef(value), running = useRef(false), fn = useRef(save);
  cur.current = value; fn.current = save;
  const flush = useCallback(async () => {
    if (running.current) return; running.current = true;
    while (JSON.stringify(cur.current) !== last.current) {
      const text = JSON.stringify(cur.current); setState("saving");
      try { const r = await fn.current(cur.current); if (!r.ok) { setState("error"); setMessage(r.message); break; } last.current = text; setState("saved"); }
      catch { setState("error"); setMessage("Not saved. Check your connection."); break; }
    }
    running.current = false;
  }, []);
  const text = JSON.stringify(value);
  useEffect(() => { if (text === last.current) return; const t = setTimeout(flush, 600); return () => clearTimeout(t); }, [text, flush]);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => { if (JSON.stringify(cur.current) !== last.current) { flush(); e.preventDefault(); } };
    window.addEventListener("beforeunload", leave);
    return () => { window.removeEventListener("beforeunload", leave); flush(); };
  }, [flush]);
  return { flush, note: <span aria-live="polite" className={`text-sm ${state === "error" ? "oops" : "text-soft"}`}>{state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "error" ? <>{message} <button type="button" className="link" onClick={flush}>Try again</button></> : "Saves as you type"}</span> };
}
/** A tick box that responds at once, and goes back if saving fails. */
export function Tick({ on, save, after, ask, children, label, className = "size-5" }: { on: boolean; save: (on: boolean) => Promise<Result>; after?: (on: boolean) => void; ask?: string; children?: React.ReactNode; label?: string; className?: string }) {
  const { busy, res, run } = useAct(), [v, setV] = useState(on), [was, setWas] = useState(on);
  if (was !== on) { setWas(on); setV(on); }
  const box = <input type="checkbox" aria-label={label} className={`shrink-0 accent-[#00603c] ${children ? "mt-0.5" : ""} ${className}`} checked={v} aria-busy={busy} onChange={(e) => { const x = e.target.checked; if (busy || (x && ask && !window.confirm(ask))) return; setV(x); run(() => save(x), (r) => (r.ok ? after?.(x) : setV(!x))); }} />;
  return <span className={children ? "block" : "contents"}>{children ? <label className="flex min-h-11 items-start gap-3 py-2.5">{box}<span>{children}</span></label> : <label className="-m-2.5 flex shrink-0 cursor-pointer self-start p-2.5">{box}</label>}{res && !res.ok && <Msg res={res} />}</span>;
}
export function Copy({ text, children = "Copy", className = "btn btn-quiet", onDone, disabled }: { text: string; children?: React.ReactNode; className?: string; onDone?: () => void; disabled?: boolean }) {
  const [ok, setOk] = useState<boolean | null>(null);
  return <button type="button" className={className} disabled={disabled} onClick={async () => {
    try { await navigator.clipboard.writeText(text); setOk(true); onDone?.(); } catch { setOk(false); window.prompt("Copy this:", text); }
    setTimeout(() => setOk(null), 1800);
  }}>{ok ? "Copied" : children}</button>;
}
export function In({ label, value, set, hint, area, ...p }: { label: string; value: string; set: (v: string) => void; hint?: string; area?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value">) {
  return <label className="block"><span className="label">{label}</span>{area ? <textarea className="field" value={value} placeholder={p.placeholder} onChange={(e) => set(e.target.value)} /> : <input {...p} className="field" value={value} onChange={(e) => set(e.target.value)} />}{hint && <span className="hint mt-1 block">{hint}</span>}</label>;
}
