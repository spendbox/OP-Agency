// The one place that decides which leads are on screen, so "delete all that match" can never mean something else.
export type LeadFilter = { niche?: string; stage?: string; text?: string };
export const cleanText = (v: unknown) => String(v ?? "").replace(/[^\p{L}\p{N}\s@.'&-]/gu, "").trim().slice(0, 60);
export function leadFilter<Q>(query: Q, f: LeadFilter): Q {
  let q = query as any; const text = cleanText(f.text);
  if (f.niche) q = q.eq("niche_id", String(f.niche));
  if (f.stage) q = q.eq("stage", String(f.stage)); else if (!text) q = q.not("stage", "in", "(won,lost)");
  if (text) { const p = `"%${text}%"`; q = q.or(`business.ilike.${p},city.ilike.${p},contact.ilike.${p},email.ilike.${p}`); }
  return q;
}
