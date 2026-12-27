import type { Stage } from "./types";
export type Mini = { niche_id: string | null; stage: Stage; source: string };
const REACH: Stage[] = ["new", "contacted", "discovery_booked", "discovery_done", "audit_ready", "video_booked", "proposal_sent", "won"];
/** Counts by where each lead is now. Lost leads count only in the total and in lost. */
export function funnel(l: Mini[]) {
  const at = (s: Stage) => l.filter((x) => x.stage !== "lost" && REACH.indexOf(x.stage) >= REACH.indexOf(s)).length;
  return { leads: l.length, contacted: at("contacted"), calls: at("discovery_booked"), audits: at("audit_ready"), proposals: at("proposal_sent"), won: at("won"), lost: l.filter((x) => x.stage === "lost").length, website: l.filter((x) => x.source === "website").length };
}
