"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { hold } from "@/lib/busy";
/** Starts one Claude job and waits for it. The answer is saved on the server, so a dropped connection loses nothing. */
export function useJob<T = unknown>(url: string) {
  const [busy, setBusy] = useState(false), [bad, setBad] = useState(""), lock = useRef(false), router = useRouter();
  const run = async (after?: (d: T) => void, before?: () => Promise<string | void>) => {
    if (lock.current) return; lock.current = true; const done = hold(); setBusy(true); setBad("");
    try {
      const stop = await before?.(); if (stop) { setBad(stop); return; }
      const d = JSON.parse(await (await fetch(url, { method: "POST" })).text()) as T & { message?: string }; if (d.message) { setBad(d.message); return; } after?.(d); router.refresh();
    } catch { setBad("The connection dropped. Refresh this page in a minute: the result is saved if it finished."); } finally { lock.current = false; setBusy(false); done(); }
  };
  return { busy, bad, run };
}
/** The button for one Claude job. Nothing runs, and nothing is charged, until it is pressed. */
export function WriteButton({ url, children, again, ready, stop = "", quiet, ask, time = "about a minute" }: { url: string; children: string; again?: string; ready: boolean; stop?: string; quiet?: boolean; ask?: string; time?: string }) {
  const { busy, bad, run } = useJob(url);
  return <div><div className="flex flex-wrap items-center gap-3">{ready ? <button type="button" className={`btn ${quiet || again ? "btn-quiet" : ""}`} disabled={busy || !!stop} onClick={() => { if (!ask || window.confirm(ask)) run(); }}>{busy ? "Working…" : again ?? children}</button> : <span className="tag tag-warn">Needs ANTHROPIC_API_KEY in Vercel</span>}{busy && <span role="status" className="text-sm">This takes {time}. Keep this page open.</span>}</div>{stop && <p className="hint mt-2">{stop}</p>}{bad && <p role="alert" className="oops mt-2">{bad}</p>}</div>;
}
export const spent = (n?: number) => (n ? `, for about $${n.toFixed(2)}` : "");
