"use client";
import Link from "next/link";
import { useState } from "react";
import { importRows } from "@/app/actions/leads";
import { hold } from "@/lib/busy";
import { parseCsv } from "@/lib/csv";
import { emailOk, readBook, type Read } from "@/lib/import";
import { readSheet, SheetError } from "@/lib/readsheet";
import { leadScore, scoreTag } from "@/lib/score";
import type { Niche } from "@/lib/types";
const MAX = 25_000_000, PART = 250, s = (n: number) => (n === 1 ? "" : "s");
/** Reads the file here in the browser, shows what it holds, and saves only when asked. */
export function ImportLeads({ niches, pick }: { niches: Pick<Niche, "id" | "name">[]; pick?: string }) {
  const [niche, setNiche] = useState(pick ?? (niches.length === 1 ? niches[0].id : "")), [text, setText] = useState(""), [read, setRead] = useState<Read | null>(null), [bad, setBad] = useState(""), [busy, setBusy] = useState(""), [done, setDone] = useState(""), [needEmail, setNeedEmail] = useState(false);
  const show = (r: Read) => { setDone(""); if (r.rows.length) { setBad(""); setRead(r); } else { setRead(null); setBad(r.lines ? `All ${r.lines} lines were closed businesses or postal codes, so there is nothing to add.` : "No businesses found. The list needs a column called “name” or “business”."); } };
  const file = async (f: File | undefined) => {
    if (!f) return; setRead(null); setDone(""); setBad(""); if (f.size > MAX) { setBad("This file is over 25 MB. Split it into smaller files."); return; }
    const end = hold(); setBusy("Reading the file…"); await new Promise((r) => setTimeout(r, 30));
    try { show(readBook(readSheet(new Uint8Array(await f.arrayBuffer())))); } catch (e) { setBad(e instanceof SheetError ? e.message : "This file couldn’t be read. Download it again from Outscraper as Excel or CSV."); } finally { end(); setBusy(""); }
  };
  const rows = (read?.rows ?? []).filter((r) => !needEmail || emailOk(r)), count = (f: (r: Read["rows"][number]) => boolean) => rows.filter(f).length;
  const save = async () => {
    if (!niche) { setBad("Choose a niche first."); return; } setBad(""); const end = hold(); let added = 0, filled = 0, same = 0;
    try {
      for (let i = 0; i < rows.length; i += PART) {
        setBusy(`Saving ${Math.min(i + PART, rows.length)} of ${rows.length}…`); const r = await importRows(niche, rows.slice(i, i + PART));
        if (!r.ok) { setBad(`${r.message}${added ? ` ${added} were saved before this.` : ""}`); return; } added += r.added; filled += r.filled; same += r.same;
      }
      setRead(null); setText(""); setDone(`${added} added.${filled ? ` ${filled} you already had got new details.` : ""}${same ? ` ${same} already there.` : ""}`);
    } catch { setBad(`The connection dropped. ${added} were saved. Save again to finish: nothing is added twice.`); } finally { end(); setBusy(""); }
  };
  const gaps = ([["with a usable email", emailOk], ["with a phone number", (r) => !!r.phone], ["with a website", (r) => !!r.website], ["with a contact name", (r) => !!r.contact]] as [string, (r: Read["rows"][number]) => boolean][]).map(([t, f]) => [t, count(f)] as const);
  const left = read ? ([[read.repeats, "repeated line", "joined together"], [read.closed, "closed business", "left out"], [read.notBusiness, "postal code or town", "left out"]] as const).filter(([n]) => n) : [];
  return <div className="space-y-4"><label className="block"><span className="label">Niche</span><select className="field" value={niche} onChange={(e) => setNiche(e.target.value)}><option value="">Choose one</option>{niches.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select></label>
    <label className="block"><span className="label">Choose the file from Outscraper</span><input type="file" accept=".xlsx,.csv,.tsv,.txt" className="field" disabled={!!busy} onChange={(e) => { file(e.target.files?.[0]); e.target.value = ""; }} /><span className="hint mt-1 block">Excel or CSV, just as it was downloaded. Emails, phone numbers, websites, names and reviews are found by themselves.</span></label>
    <details><summary className="link min-h-11 cursor-pointer py-2">Or paste a list</summary><label className="mt-2 block"><span className="label">Paste from Google Sheets</span><textarea className="field font-mono lg:text-sm" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Business, City, Phone, Email, Website, Contact\nCedar Barns, Ocala, 555-0100"} /></label><button type="button" className="btn btn-quiet mt-2" disabled={!text.trim() || !!busy} onClick={() => show(readBook([parseCsv(text)]))}>Read this list</button></details>
    {bad && <p role="alert" className="oops">{bad}</p>}{done && <p role="status" className="good font-semibold">{done} <Link className="link" href={`/admin/leads${niche ? `?niche=${niche}` : ""}`}>See the leads</Link></p>}{busy && !read && <p role="status">{busy}</p>}
    {read && <div className="rounded-lg border border-line p-4"><h3 className="text-lg">{rows.length} business{rows.length === 1 ? "" : "es"} ready to add</h3><ul className="mt-2 text-sm">{gaps.map(([t, n]) => <li key={t}><strong>{n}</strong> {t}</li>)}{left.map(([n, t, w]) => <li key={t} className="text-soft">{n} {t.replace(/business$/, n === 1 ? "business" : "businesses").replace(/(line)$/, `$1${s(n)}`).replace(/^postal code or town$/, n === 1 ? "postal code or town" : "postal codes or towns")} {w}</li>)}</ul>
      <label className="mt-2 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-[#00603c]" checked={needEmail} onChange={(e) => setNeedEmail(e.target.checked)} />Only add businesses with a working email</label>
      <ul className="mt-1 divide-y divide-line text-sm">{rows.slice(0, 5).map((r, i) => { const { score, missing } = leadScore(r); return <li key={i} className="flex items-start justify-between gap-3 py-2"><span className="min-w-0"><strong className="block break-words">{r.business}</strong><span className="block break-words text-soft">{[r.city, r.contact, r.email, r.phone].filter(Boolean).join(", ")}</span>{missing.length > 0 && <span className="block text-soft">Missing: {missing.join(", ")}</span>}</span><span className={`tag ${scoreTag(score)}`}>{score}</span></li>; })}</ul>{rows.length > 5 && <p className="hint">And {rows.length - 5} more.</p>}
      <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="btn" disabled={!!busy || !rows.length} onClick={save}>{busy || `Add ${rows.length} lead${s(rows.length)}`}</button><button type="button" className="btn btn-quiet" disabled={!!busy} onClick={() => setRead(null)}>Cancel</button></div></div>}</div>;
}
