"use client";
import { useRef, useState } from "react";
import { safeUrl } from "@/lib/format";
import type { Site } from "@/lib/auto";
export type Found = { type: "site"; sites: Site[]; listings: string; source: string } | { type: "answer"; question: string; answer: string; sources: string };
type Line = Found | { type: "miss"; what: string } | { type: "done"; cost: number; failed: number; problem: string };
/** One button that fills in the websites, competitors, AI answers and gaps. */
export function AutoCheck({ id, ready, ask, questions, onFound, onDone }: { id: string; ready: boolean; ask: { keyword: string; area: string; rivals: string[] }; questions: string[]; onFound: (f: Found) => void; onDone: () => void }) {
  const total = questions.length + 1, [n, setN] = useState(0), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null), [seen, setSeen] = useState<Site[]>([]), lock = useRef(false);
  const run = async () => {
    if (lock.current) return; lock.current = true; setBusy(true); setN(0); setMsg(null); let ended = false;
    try {
      const r = await fetch(`/admin/leads/${id}/auto`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...ask, questions }) });
      if (!r.ok || !r.body || !r.headers.get("content-type")?.includes("ndjson")) { setMsg({ ok: false, text: (await r.json().catch(() => null))?.message ?? "That didn’t start. Please try again." }); return; }
      const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = "";
      for (;;) {
        const { value, done } = await rd.read(); if (done) break; buf += value;
        for (let i; (i = buf.indexOf("\n")) >= 0; buf = buf.slice(i + 1)) {
          const l = JSON.parse(buf.slice(0, i)) as Line;
          if (l.type === "done") { ended = true; onDone(); setMsg(l.failed ? { ok: false, text: `${l.failed} of ${total} parts didn’t finish. ${l.problem} What was found is saved.` } : { ok: true, text: `Done. This cost about $${l.cost.toFixed(2)}. Check what it found before you show a client.` }); }
          else { setN((x) => x + 1); if (l.type !== "miss") onFound(l); if (l.type === "site") setSeen(l.sites.filter((s) => s.seen)); }
        }
      }
      if (!ended) setMsg({ ok: false, text: "The check stopped early. What was found is saved." });
    } catch { setMsg({ ok: false, text: "The connection dropped. What was found is saved." }); } finally { lock.current = false; setBusy(false); }
  };
  return <section className="mt-4 rounded-xl bg-sign p-5 text-white">
    <div className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0 flex-1 basis-72"><h2 className="text-xl">Automatic check</h2><p className="mt-1 text-white/90">Claude reads the websites, finds competitors if you haven’t chosen any, asks {questions.length} customer questions and picks the gaps. Map positions and Google reviews are still yours to add.</p></div>
      {ready ? <button type="button" className="btn btn-go" disabled={busy || !ask.keyword} onClick={run}>{busy ? "Checking…" : "Run the check"}</button> : <span className="tag tag-warn">Needs ANTHROPIC_API_KEY</span>}</div>
    {!ready && <p className="mt-3 text-sm text-white/90">The owner adds this key in Vercel. The steps are in the setup guide.</p>}
    {busy && <div className="mt-4"><div className="h-2.5 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-label="Automatic check" aria-valuemin={0} aria-valuemax={total} aria-valuenow={n}><div className="h-full bg-caution transition-[width] duration-500" style={{ width: `${Math.max(4, (n / total) * 100)}%` }} /></div><p className="mt-2 text-sm">{n} of {total} parts done. This can take a few minutes. Keep this page open.</p></div>}
    {msg && <p className={`mt-4 rounded-lg bg-white p-3 text-sm ${msg.ok ? "text-ink" : "oops"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
    {seen.length > 0 && <ul className="mt-3 space-y-2 rounded-lg bg-white p-3 text-sm text-ink">{seen.map((s) => <li key={s.name + s.website}><strong>{s.name}</strong>{safeUrl(s.website) && <> (<a className="link" href={safeUrl(s.website)} target="_blank" rel="noopener noreferrer">website</a>)</>}: {s.seen}</li>)}</ul>}
  </section>;
}
