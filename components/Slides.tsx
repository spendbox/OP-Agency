"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { aiAsked, aiNamed, engines, topThree } from "@/lib/audit";
import { DELIVERABLES } from "@/lib/playbook";
import { money, niceDate } from "@/lib/format";
import type { Audit } from "@/lib/types";
import { Legend, RankGrid } from "./RankGrid";
export const SLIDES = ["Your map", "The competitor’s map", "Why it is happening", "AI answers", "The first 30 days", "The price"];
function useDeck(id: string) {
  const [at, setAt] = useState(0), ch = useRef<BroadcastChannel | null>(null), cur = useRef(0);
  useEffect(() => { const c = new BroadcastChannel("onepad-" + id); ch.current = c; c.onmessage = (e) => { if (e.data === "where") c.postMessage(cur.current); else if (Number.isInteger(e.data)) { cur.current = e.data; setAt(e.data); } }; c.postMessage("where"); return () => c.close(); }, [id]);
  const go = useCallback((n: number) => { const x = Math.max(0, Math.min(SLIDES.length - 1, n)); cur.current = x; setAt(x); ch.current?.postMessage(x); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (["ArrowRight", "PageDown", " "].includes(e.key)) { if (e.target instanceof HTMLButtonElement && e.key === " ") return; e.preventDefault(); go(cur.current + 1); } if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(cur.current - 1); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [go]);
  return { at, go };
}
export function Deck({ id, a, price }: { id: string; a: Audit; price: number }) {
  const { at, go } = useDeck(id), n = a.size * a.size, x0 = useRef(0), [blocked, setBlocked] = useState(false);
  const Map = ({ i }: { i: number }) => <div className="grid h-full items-center gap-6 md:grid-cols-[1fr_auto] md:gap-12"><div><h1 className="text-[2.2rem] sm:text-[3.4rem]">{a.biz[i].name}</h1><p className="font-sign mt-6 text-[4.5rem] leading-none font-extrabold text-sign sm:text-[7rem]">{topThree(a.biz[i].ranks)}<span className="text-[2rem] text-ink sm:text-[3rem]"> of {n}</span></p><p className="mt-2 text-xl sm:text-2xl">places where you’d see them in the top three</p><p className="mt-5 text-soft sm:text-lg">Google Maps search for “{a.keyword}”, {niceDate(a.checkedOn)}</p><Legend className="mt-5 sm:!text-base" /></div><div className="mx-auto w-full max-w-[min(100%,68vh)] overflow-hidden rounded-2xl border border-line md:w-[68vh]"><RankGrid ranks={a.biz[i].ranks} size={a.size} radius={a.radius} label={`${a.biz[i].name}: top three at ${topThree(a.biz[i].ranks)} of ${n} points`} /></div></div>;
  const body = [
    <Map key="0" i={0} />, <Map key="1" i={1} />,
    <div key="2" className="mx-auto max-w-5xl"><h1 className="text-[2.2rem] sm:text-[3.4rem]">Three things explain most of it</h1><ol className="mt-8 space-y-5">{a.gaps.filter((g) => g.title).map((g, i) => <li key={i} className="grid grid-cols-[3rem_1fr] sm:grid-cols-[5rem_1fr]"><span className="font-sign text-4xl font-extrabold text-low sm:text-6xl">{i + 1}</span><span><strong className="text-xl sm:text-3xl">{g.title}</strong><span className="mt-1 block text-lg text-soft sm:text-2xl">{g.evidence}</span></span></li>)}</ol></div>,
    <div key="3" className="mx-auto max-w-5xl"><h1 className="text-[2.2rem] sm:text-[3.4rem]">Who AI tools name</h1><p className="mt-3 text-lg text-soft sm:text-2xl">We asked {aiAsked(a)} questions in {engines(a)} on {niceDate(a.checkedOn)}.</p><ul className="mt-9 space-y-6">{a.biz.map((b, i) => b.name && <li key={i}><div className="flex justify-between gap-4 text-xl font-bold sm:text-3xl"><span>{b.name}</span><span>{aiNamed(a, i)}</span></div><div className="mt-2 h-6 rounded bg-line"><div className={`h-6 rounded ${i ? "bg-soft" : "bg-sign"}`} style={{ width: `${aiAsked(a) ? (aiNamed(a, i) / aiAsked(a)) * 100 : 0}%` }} /></div></li>)}</ul></div>,
    <div key="4" className="mx-auto max-w-5xl"><h1 className="text-[2.2rem] sm:text-[3.4rem]">What we deliver in the first 30 days</h1><ol className="mt-6 grid gap-x-10 gap-y-3 md:grid-cols-2">{DELIVERABLES.map((d, i) => <li key={d} className="grid grid-cols-[2.2rem_1fr] border-t border-line pt-3 text-base sm:text-xl"><strong className="font-sign text-sign">{i + 1}</strong>{d}</li>)}</ol></div>,
    <div key="5" className="text-center"><h1 className="text-[2rem] sm:text-[3rem]">Local & AI Search Growth Program</h1><p className="font-sign mt-8 text-[4.5rem] leading-none font-extrabold text-sign sm:text-[9rem]">{money(price)}</p><p className="mt-3 text-2xl sm:text-3xl">a month</p></div>,
  ];
  return <main className="flex h-dvh flex-col bg-white" onTouchStart={(e) => (x0.current = e.touches[0].clientX)} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 70) go(at + (d < 0 ? 1 : -1)); }}>
    <div className="flex flex-1 flex-col overflow-y-auto p-5 sm:p-12" aria-live="polite"><div className="m-auto w-full">{body[at]}</div></div>
    <footer className="flex items-center justify-between gap-2 border-t border-line px-3 py-2"><span className="flex gap-2"><button className="btn btn-quiet" onClick={() => go(at - 1)} disabled={!at}>Back</button><button className="btn btn-quiet" onClick={() => go(at + 1)} disabled={at === SLIDES.length - 1}>Next</button></span><span className="text-sm text-soft">{at + 1} of {SLIDES.length}</span><span className="flex gap-2"><button className="btn btn-quiet hidden sm:inline-flex" onClick={() => setBlocked(!window.open(`/admin/leads/${id}/present/notes`, "onepad-notes", "width=520,height=760"))}>{blocked ? "Allow pop-ups, then try again" : "My notes"}</button><button className="btn btn-quiet" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}>Full screen</button></span></footer></main>;
}
export function NotesWindow({ id, notes }: { id: string; notes: { say: string; tip?: string }[][] }) {
  const { at, go } = useDeck(id);
  return <main className="min-h-dvh bg-ink p-5 text-white"><p className="text-sm text-white/80">Only you can see this window. Share the slides window, not your whole screen.</p><h1 className="mt-4 text-2xl text-caution">{at + 1}. {SLIDES[at]}</h1><div className="mt-4 space-y-5">{notes[at].map((n, i) => <div key={i}>{n.tip && <p className="mb-1 text-sm font-semibold text-caution">{n.tip}</p>}<p className="text-[1.15rem] leading-relaxed whitespace-pre-line">{n.say}</p></div>)}</div>
    <div className="mt-8 flex items-center gap-3"><button className="btn btn-quiet" disabled={!at} onClick={() => go(at - 1)}>Back</button><button className="btn btn-go" disabled={at === SLIDES.length - 1} onClick={() => go(at + 1)}>Next slide</button></div>{at < SLIDES.length - 1 && <p className="mt-4 text-white/80">Next: {SLIDES[at + 1]}</p>}</main>;
}
