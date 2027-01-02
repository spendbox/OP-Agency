"use client";
import { getFile } from "@/lib/busy";
import { Fold } from "./Phone";
import Link from "next/link";
import { useRef, useState } from "react";
import { saveAccount, saveAgreement } from "@/app/actions/agreement";
import { agreementMissing, agreementParts, canSign, ENDING, type AgreementInfo, type Priced } from "@/lib/agreement";
import { niceDate } from "@/lib/format";
import type { Account, Agreement } from "@/lib/types";
import { In, Msg, useAct, useAutosave } from "./ui";
const Ink = ({ d, className = "" }: { d: string; className?: string }) => <svg viewBox="0 0 320 110" className={className} role="img" aria-label="Signature"><path d={d} fill="none" stroke="#14306b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** Draw with a finger or a mouse. The line is kept as numbers, not as a picture. */
export function SignaturePad({ start }: { start: string }) {
  const [d, setD] = useState(start), pts = useRef<[number, number][]>([]), base = useRef("");
  const at = (e: React.PointerEvent<SVGSVGElement>): [number, number] => { const b = e.currentTarget.getBoundingClientRect(), r = (n: number, max: number) => Math.round(Math.min(max, Math.max(0, n)) * 10) / 10; return [r(((e.clientX - b.left) / b.width) * 320, 320), r(((e.clientY - b.top) / b.height) * 110, 110)]; };
  const line = (p: [number, number][]) => { let s = `M${p[0].join(" ")}`; for (let i = 1; i < p.length - 1; i++) s += `Q${p[i].join(" ")} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`; return s + `L${p.at(-1)!.join(" ")}`; };
  return <div><span className="label">Signature</span><input type="hidden" name="signature" value={d} />
    <svg viewBox="0 0 320 110" role="img" aria-label="Draw the signature here" className="w-full max-w-md cursor-crosshair touch-none rounded-lg border border-line bg-white"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pts.current = [at(e)]; base.current = d; }}
      onPointerMove={(e) => { if (!pts.current.length) return; const p = at(e), l = pts.current.at(-1)!; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return; pts.current.push(p); setD(base.current + line(pts.current)); }}
      onPointerUp={() => { pts.current = []; }} onPointerCancel={() => { pts.current = []; }}>
      <path d="M16 96H304" stroke="#d5dfd8" strokeWidth="1" /><path d={d || undefined} fill="none" stroke="#14306b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
    <div className="mt-2 flex flex-wrap items-center gap-3"><button type="button" className="btn btn-quiet" onClick={() => setD("")}>Clear and draw again</button><span className="hint">Only use it with that person’s permission. Press Save after drawing.</span></div></div>;
}

export function AgreementTool({ id, start, s, pay, owner }: { id: string; start: Agreement; s: AgreementInfo["s"]; pay: Priced; owner: boolean }) {
  const [v, setV] = useState(start), [list, setList] = useState<Account[]>(s.accounts), pick = (k: string) => list.find((x) => x.id === k), [acc, setAcc] = useState({ name: pick(start.account)?.name ?? "", details: pick(start.account)?.details ?? "" });
  const { note } = useAutosave(v, (x) => saveAgreement(id, x)), save = useAct(), get = useAct(), saved = pick(v.account), dirty = owner && (acc.name !== (saved?.name ?? "") || acc.details !== (saved?.details ?? ""));
  const set = (k: keyof Agreement) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  // The preview shows the account as it is being typed.
  const live: AgreementInfo = { a: { ...v, account: v.account || "new" }, pay, s: { ...s, accounts: dirty ? [{ ...acc, id: v.account || "new" }] : list } }, missing = agreementMissing(live), ready = canSign(s);
  const choose = (k: string) => { const a = pick(k); setAcc({ name: a?.name ?? "", details: a?.details ?? "" }); set("account")(k); };
  async function keep() {
    const r = await saveAccount(v.account, acc.name, acc.details); if (!r.ok || !r.id) return { r, account: v.account };
    const row = { id: r.id, name: acc.name.trim() || "Main account", details: acc.details.trim() }; setList((l) => (l.some((x) => x.id === row.id) ? l.map((x) => (x.id === row.id ? row : x)) : [...l, row])); setAcc({ name: row.name, details: row.details }); set("account")(row.id);
    return { r, account: row.id };
  }
  const download = () => get.run(async () => {
    let account = v.account;
    if (dirty) { const k = await keep(); if (!k.r.ok) return k.r; account = k.account; }
    const r = await saveAgreement(id, { ...v, account }); if (r.ok) await getFile(`/admin/leads/${id}/pdf/agreement`); return r;
  });
  return <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]"><div className="space-y-5">
    <section className="card"><div className="flex items-center justify-between gap-2"><h2 className="text-xl">The client</h2>{note}</div><div className="mt-3 space-y-3"><In label="Business name" value={v.business} set={set("business")} hint="Use the full legal name." maxLength={200} /><div className="grid gap-3 sm:grid-cols-2"><In label="Who signs" value={v.person} set={set("person")} maxLength={200} /><In label="Their job title" value={v.role} set={set("role")} maxLength={200} /></div><In label="Business address" value={v.address} set={set("address")} maxLength={400} /><In label="Agreement date" type="date" value={v.date} set={set("date")} /></div></section>
    <section className="card"><h2 className="text-xl">Where they pay</h2><div className="mt-3 space-y-3">{(list.length > 0) && <label className="block"><span className="label">Account</span><select className="field" value={v.account} onChange={(e) => choose(e.target.value)}>{!saved && v.account && <option value={v.account}>Choose an account</option>}{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}{(owner || !v.account) && <option value="">{owner ? "Add a new account" : "Choose an account"}</option>}</select></label>}
      {owner ? <><In label="Name for this account" value={acc.name} set={(name) => setAcc({ ...acc, name })} placeholder="US dollars" hint="Only your team sees this name." maxLength={80} /><In area label="Account details" value={acc.details} set={(details) => setAcc({ ...acc, details })} placeholder={"Account name:\nBank:\nAccount number:\nRouting number:"} hint="Printed exactly as you type it. A change here also changes other agreements that use this account." />
        <div className="flex flex-wrap items-center gap-2"><button type="button" className="btn btn-quiet" disabled={save.busy || !dirty} onClick={() => save.run(async () => (await keep()).r)}>{save.busy ? "Saving…" : "Save account"}</button>{saved && <button type="button" className="btn btn-bad" disabled={save.busy} onClick={() => { if (window.confirm(`Remove ${saved.name}?`)) save.run(async () => { const r = await saveAccount(saved.id, "", "", true); if (r.ok) { setList((l) => l.filter((x) => x.id !== saved.id)); setAcc({ name: "", details: "" }); set("account")(""); } return r; }); }}>Remove</button>}</div><Msg res={save.res} /></>
        : <p className="hint">{list.length ? "Only the owner can change the account details." : "The owner needs to add the account details first."}</p>}</div></section>
    <section className="card"><h2 className="text-xl">Terms</h2><div className="mt-3 space-y-3"><In area label="How it ends" value={v.ending} set={set("ending")} hint="How long they’re tied in, and how much notice to give." />{!v.ending.trim() && <button type="button" className="btn btn-quiet" onClick={() => set("ending")(ENDING)}>Use 90 days, then 30 days’ notice</button>}<In area label="Other terms" value={v.other} set={set("other")} hint="One on each line. The work, the price and the two lines that protect your payment are always included." /></div></section>
    <section className="card"><h2 className="text-xl">Your signature</h2>{ready ? <label className="mt-2 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-[#00603c]" checked={v.sign === "yes"} onChange={(e) => set("sign")(e.target.checked ? "yes" : "no")} /><span>Sign it as {s.signer_name}</span></label> : <p className="mt-2">No signature saved yet, so the PDF leaves a line to sign by hand.</p>}{owner && <Link className="link" href="/admin/settings">{ready ? "Change the signature" : "Add a signature in Settings"}</Link>}</section>
    <section className="card">{missing.length > 0 && <div role="status"><strong>Before you can download it</strong><ul className="mt-1 list-disc pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul></div>}{!s.postal_address.trim() && <p className="hint mt-2">Your own postal address isn’t in Settings yet, so it won’t show.</p>}<button type="button" className="btn mt-3" disabled={get.busy || missing.length > 0} onClick={download}>{get.busy ? "Preparing…" : "Download PDF"}</button><Msg res={get.res} /></section></div>
    <section className="card lg:p-6 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto" aria-label="Preview"><Fold phone title="See the agreement" className=""><div className="max-lg:mt-4"><AgreementView x={live} /></div></Fold></section></div>;
}
function AgreementView({ x }: { x: AgreementInfo }) {
  const p = agreementParts(x), Gap = ({ t }: { t: string }) => <span className="oops">[{t}]</span>, List = ({ items }: { items: string[] }) => <ol className="list-decimal space-y-1 pl-6 marker:font-bold marker:text-sign">{items.map((t, i) => <li key={i}>{t}</li>)}</ol>;
  const Sign = ({ who, name, title, path }: { who: string; name: string; title: string; path?: string }) => <div className="min-w-0"><strong>{who}</strong><div className="flex h-20 items-end border-b border-ink">{path && <Ink d={path} className="h-[4.5rem]" />}</div><strong className="mt-1 block break-words">{name || <Gap t="Name" />}</strong><span className="text-soft block break-words">{title}</span><span className="block">Date: {path ? niceDate(p.date) : ""}</span></div>;
  return <div className="space-y-5 break-words [&_h2]:mb-2 [&_h2]:text-[1.2rem]"><div><p className="text-soft">{niceDate(p.date) || <Gap t="Date" />}</p><p className="font-sign text-[1.8rem] font-extrabold">{p.title}</p><p>{p.program}</p></div>
    <div className="grid gap-4 sm:grid-cols-2">{p.sides.map(([who, name, where]) => <div key={who} className="border-t-2 border-sign pt-2"><span className="text-soft block">{who}</span><strong className="block">{name || <Gap t="Business name" />}</strong>{where}</div>)}</div>
    <div><h2>What we deliver in the first 30 days</h2><List items={p.first} /></div><div><h2>What we deliver every month after</h2><List items={p.after} /></div>
    <div><h2>Price</h2><dl className="divide-y divide-line border-y border-line">{p.payments.map(([t, m]) => <div key={t} className="flex justify-between gap-4 py-2"><dt>{t}</dt><dd className="font-bold">{m}</dd></div>)}</dl></div>
    <div><h2>Where to pay</h2>{p.account.length ? p.account.map((t, i) => <p key={i}>{t}</p>) : <Gap t="Account details" />}</div><div><h2>What we both agree</h2><List items={p.terms} /></div><div><h2>How it ends</h2>{p.ending.length ? p.ending.map((t, i) => <p key={i}>{t}</p>) : <Gap t="How it ends" />}</div>
    <div><h2>Signatures</h2><p className="mb-3">By signing, both sides accept this agreement.</p><div className="grid grid-cols-2 gap-6"><Sign who="For us" {...p.ours} /><Sign who="For the client" {...p.theirs} /></div></div></div>;
}
