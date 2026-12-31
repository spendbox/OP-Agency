import type { Settings } from "./types";
import { TEMPLATES } from "./playbook";
export const DEFAULTS: Settings = {
  agency_name: "Onepad", your_name: "", postal_address: "", email: "", alert_email: "", phone: "", booking_url: "", about: "",
  price: 3500, deposit: 1000, target_clients: 10, target_start: "", target_days: 90,
  headline: "Be the business they find first.",
  subhead: "We help local businesses get found when people nearby search on Google, on Google Maps and on AI tools like ChatGPT.",
  faq: [
    "Can you guarantee we’ll be number one? :: No. Nobody controls Google’s rankings, and Google doesn’t allow any agency to promise a position. We commit to the work, the dates and the same map every month, so you can see whether it is moving.",
    "How long does it take? :: The first-month work is delivered by day 30. Judge the map at 90 days, not at two weeks.",
    "Do you need our passwords? :: Never. You stay the owner of every account and add us as a manager on your Google profile.",
    "What is the free map check? :: We search for your main service from different places around your area and note where you show up. You see the result on a short call.",
  ].join("\n"),
  templates: TEMPLATES,
  accounts: [], signer_name: "", signer_title: "", signature: "", agreement_ending: "", agreement_other: "",
};
/** Saved settings on top of the defaults. */
export function mergeSettings(d: unknown): Settings {
  const s = { ...DEFAULTS, ...((d ?? {}) as Partial<Settings>) };
  s.templates = TEMPLATES.map((t) => ({ ...t, ...(s.templates.find((x) => x.key === t.key) ?? {}) }));
  if (!Array.isArray(s.accounts)) s.accounts = [];
  return s;
}
/** A proposal keeps the price it was sent with, even if Settings change later. */
export const proposalPrice = (p: { price?: number; deposit?: number }, s: Pick<Settings, "price" | "deposit">) => (p.price && p.deposit ? { price: p.price, deposit: p.deposit } : { price: s.price, deposit: s.deposit });
export const faqList = (s: string) => s.split("\n").map((l) => l.split("::")).filter((p) => p.length === 2 && p[0].trim() && p[1].trim()).map(([q, a]) => ({ q: q.trim(), a: a.trim() }));
