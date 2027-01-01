export type Gap = { title: string; evidence: string };
export type Audit = { url: string; checkedOn: string; rival: string; map_top: string; map_points: string; rival_top: string; ai_asked: string; ai_named: string; ai_rival: string; gaps: Gap[] };
export type Facts = Partial<Record<
  "service" | "area" | "competitor1" | "competitor2" | "gap" | "map_checked_on" | "map_result" |
  "ai_competitor1" | "ai_competitor2" | "ai_answer" | "ai_checked_on" |
  "reviews90" | "competitor_reviews90" | "reviews_checked_on", string>>;
/** What came with an uploaded list. Shown to the team only. */
export type LeadInfo = Partial<Record<"rating" | "reviews" | "photos" | "type" | "map" | "address" | "claimed" | "email_check", string>>;
/** What Claude saw on the business's website and in search, each with the page it came from. */
export type Finding = { title: string; seen: string; why: string; url: string; line: string; fix?: string };
/** `check`, `unchecked` and `problems` are for the team only, and never go in the PDF. `ok` is when a person last said the facts are right. */
export type Research = { source?: "pdf" | "web"; ok?: string; problems?: string[]; questions?: string[]; careful?: string[]; around?: { town: string; first: string; place: string }[]; ai?: { tool: string; question: string; answer: string; names: string[]; named: boolean; date: string }[]; compare?: { what: string; them: string; other: string }[]; at?: string; site?: string; headline?: string; summary?: string; good?: { point: string; url: string }[]; gaps?: Finding[]; services?: string; pages?: string[]; towns?: string[]; check?: string[]; unchecked?: string; cost?: number };
/** One email written for one business. The greeting, sign-off, address and opt-out line are always added by the site. */
export type Draft = { key: string; subject: string; body: string; ok: string; edited?: boolean };
/** A call fitted to one business: playbook steps in new words, extra questions, and answers they may need. */
export type CallDraft = { at: string; cost: number; brief: string[]; steps: { id: string; body: string; tip: string }[]; extra: { id: string; after: string; title: string; body: string; tip: string }[]; answers: { id: string; title: string; body: string }[]; kept?: number; notes?: string[] };
export type Written = { emails?: Draft[]; emailsAt?: string; emailsCost?: number; first?: CallDraft; second?: CallDraft };
export type FileKind = "check" | "team" | "scan";
export type LeadFile = { id: string; lead_id: string; kind: FileKind; name: string; type: string; size: number; created_at: string };
export type Discovery = Partial<Record<string, string>>;
export type Proposal = { goal?: string; plan?: string; accepted_name?: string; accepted_at?: string; price?: number; deposit?: number; agreement?: Partial<Agreement> };
/** One business's agreement, as typed. The price and the account details are never kept here. */
export type Agreement = Record<"business" | "person" | "role" | "address" | "date" | "account" | "ending" | "other" | "sign", string>;
/** Somewhere clients can pay. Only the owner can add or change one. */
export type Account = { id: string; name: string; details: string };
export type NicheContent = Partial<Record<
  "service" | "headline" | "intro" | "job_value" | "job_source" | "services" | "questions" | "look_for", string>>;
export type Niche = { id: string; slug: string; name: string; published: boolean; archived: boolean; content: NicheContent; sales: Industry; created_at: string };
/** What we know about selling to an industry. Only the team sees it. */
export type Industry = Partial<Record<"status" | "job" | "covers" | "reviews" | "agencies" | "note" | "source" | "value" | "crowd" | "maps" | "demand" | "supply", string>>;
export type PlayStage = "contact" | "first" | "audit" | "second" | "close";
export type PlayKind = "check" | "say" | "ask" | "answer";
export type Play = { id: string; niche_id: string | null; stage: PlayStage; kind: PlayKind; title: string; body: string; tip: string; field: string; key: string; position: number; archived: boolean };
export type Lead = {
  id: string; niche_id: string | null; business: string; contact: string; email: string; phone: string; website: string;
  city: string; source: string; stage: Stage; do_not_contact: boolean; next_action: string; next_action_on: string | null;
  video_call_at: string; split_offered: boolean; facts: Facts; discovery: Discovery; audit: unknown; checks: Record<string, string>; proposal: Proposal; info?: LeadInfo; research?: Research; written?: Written; score?: number; created_at: string;
};
export type Activity = { id: string; lead_id: string; kind: string; body: string; created_at: string };
export type Client = { id: string; lead_id: string; niche_id: string | null; business: string; status: string; signed_on: string; started_on: string | null; review_link: string };
export type Task = {
  id: string; client_id: string; key: string; month: number; position: number; day: number; title: string; how: string; done_when: string;
  needs_approval: boolean; sent_on: string | null; done_on: string | null; note: string;
};
export type ReportData = {
  checkedOn: string; url: string; mapBefore: string; mapNow: string; mapPoints: string; aiBefore: string; aiNamed: string; aiAsked: string;
  newReviews: string; calls: string; directions: string; customers: string; work: string; next: string;
};
export type Report = { id: string; client_id: string; title: string; data: Partial<ReportData>; created_at: string };
export type Payment = { id: string; client_id: string; label: string; period: string; amount: number; due_on: string | null; waits_for_delivery: boolean; paid_on: string | null; note: string };
export type Share = { id: string; token: string; kind: string; lead_id: string | null; report_id: string | null; expires_at: string; cancelled_at: string | null; last_viewed_at: string | null };
export type Template = { key: string; name: string; day: number; subject: string; body: string };
export type Settings = {
  agency_name: string; your_name: string; postal_address: string; email: string; alert_email: string; phone: string; booking_url: string; about: string;
  price: number; deposit: number; target_clients: number; target_start: string; target_days: number;
  headline: string; subhead: string; faq: string; templates: Template[];
  accounts: Account[]; signer_name: string; signer_title: string; signature: string; agreement_ending: string; agreement_other: string;
};
export type Stage = "new" | "contacted" | "discovery_booked" | "discovery_done" | "audit_ready" | "video_booked" | "proposal_sent" | "won" | "lost";
export const STAGES: [Stage, string][] = [
  ["new", "New"], ["contacted", "Contacted"], ["discovery_booked", "First call booked"], ["discovery_done", "First call done"],
  ["audit_ready", "Audit ready"], ["video_booked", "Second call booked"], ["proposal_sent", "Proposal sent"], ["won", "Won"], ["lost", "Lost"],
];
export const stageName = (s: string) => STAGES.find(([k]) => k === s)?.[1] ?? s;
