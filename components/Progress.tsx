import Link from "next/link";
import { STAGES, type Lead } from "@/lib/types";
/** Where this sale is, and the one thing to do next. */
export function Progress({ lead, emailed }: { lead: Lead; emailed: number }) {
  const r = lead.research ?? {}, w = lead.written ?? {}, n = STAGES.findIndex(([k]) => k === lead.stage), past = (s: string) => lead.stage !== "lost" && n >= STAGES.findIndex(([k]) => k === s), b = `/admin/leads/${lead.id}`;
  const steps: [string, boolean, string, string][] = [
    ["Gap check", !!r.at || emailed > 0, `${b}/gaps`, "Make the gap check"], ["Facts checked", !!r.ok || emailed > 0, `${b}/gaps`, "Check the facts"], ["Emails written", !!w.emails || emailed > 0, `${b}/messages`, "Write emails 1 to 4"], ["First email sent", emailed > 0 || past("contacted"), `${b}/messages`, "Send email 1"],
    ["First call", past("discovery_done"), `${b}/call`, w.first ? "Open the first call" : "Write the first call"], ["Map scan read", past("audit_ready"), `${b}/second`, "Add the scan"], ["Second call", past("proposal_sent"), `${b}/second`, "Open the second call"], ["Won", lead.stage === "won", `${b}/proposal`, "Open the proposal"],
  ];
  const last = steps.findLastIndex((x) => x[1]), at = steps.findIndex((x, i) => !x[1] && i > last), next = steps[at];
  if (lead.do_not_contact || lead.stage === "lost") return null;
  return <section className="card lg:col-span-2" aria-label="Where this sale is"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl">{next ? `Next: ${next[3].toLowerCase()}` : "This lead is a client"}</h2><p className="hint">Step {next ? at + 1 : steps.length} of {steps.length}</p></div>{next && <Link className="btn" href={next[2]}>{next[3]}</Link>}</div>
    <ol className="mt-4 grid grid-cols-4 gap-x-1.5 gap-y-3 sm:grid-cols-8">{steps.map(([t, done], i) => { const on = done || i < last; return <li key={t} className="text-xs leading-tight"><span className={`mb-1.5 block h-2 rounded-sm ${on ? "bg-sign" : i === at ? "bg-caution-deep" : "bg-line"}`} /><span className={on || i === at ? "font-semibold" : "text-soft"}>{t}</span>{on && <span className="sr-only">, done</span>}</li>; })}</ol></section>;
}
