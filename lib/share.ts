import "server-only";
import { serverDb } from "./supabase";
import { fullAudit } from "./audit";
import { mergeSettings, proposalPrice } from "./settings";
import { fullReport } from "./report";
import type { Audit, Proposal } from "./types";
import type { ProposalInfo, ReportInfo } from "./pdf";
type Who = { agency_name: string; postal_address: string; email: string };
export type Shared = { who: Who } & ({ kind: "audit"; a: Audit } | { kind: "proposal"; x: ProposalInfo; accepted: boolean } | { kind: "report"; x: ReportInfo });
/** Opens a private link. Picks only the one document it was made for, for that one business. */
export async function openShare(token: string, seen = false): Promise<Shared | null> {
  if (!/^[\w-]{40,60}$/.test(token)) return null;
  const db = serverDb(), { data: s, error } = await db.from("shares").select("id,kind,lead_id,report_id,expires_at,cancelled_at").eq("token", token).maybeSingle();
  if (error) throw new Error(error.message);
  if (!s || s.cancelled_at || Date.parse(s.expires_at) <= Date.now()) return null;
  const { data: st } = await db.from("settings").select("data").eq("id", 1).single(), all = mergeSettings(st?.data), who = { agency_name: all.agency_name, postal_address: all.postal_address, email: all.email };
  if (seen) await db.from("shares").update({ last_viewed_at: new Date().toISOString() }).eq("id", s.id);
  if (s.kind === "report") {
    const { data: r } = await db.from("reports").select("title,data,clients(business,leads(audit))").eq("id", s.report_id).single(); if (!r) return null;
    const c = r.clients as unknown as { business: string; leads: { audit: Partial<Audit> } }, before = fullAudit(c.leads.audit, [c.business]);
    return { who, kind: "report", x: { title: r.title, business: c.business, before, d: fullReport(r, before) } };
  }
  const { data: l } = await db.from("leads").select("business,contact,audit,proposal,split_offered").eq("id", s.lead_id).single(); if (!l) return null;
  const a = fullAudit(l.audit, [l.business]); if (s.kind === "audit") return { who, kind: "audit", a };
  const p = l.proposal as Proposal;
  return { who, kind: "proposal", accepted: !!p.accepted_at, x: { business: l.business, contact: l.contact, p, gaps: a.gaps, ...proposalPrice(p, all), split: l.split_offered } };
}
