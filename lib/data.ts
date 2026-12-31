import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { staff } from "./auth";
import type { Lead, Niche, Play, PlayStage, Share } from "./types";
type Resp<T> = { data: T | null; error: { message: string } | null };
/** Shows the "didn't load" page instead of pretending the list is empty. */
export function must<T>(r: Resp<T>): T { if (r.error || r.data === null) throw new Error(r.error?.message ?? "No data"); return r.data; }
/** Reads every row, past the database's 1,000 row page. */
export async function all<T>(q: (from: number, to: number) => PromiseLike<Resp<unknown[]>>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; ; i += 1000) { const d = must(await q(i, i + 999)) as T[]; out.push(...d); if (d.length < 1000) return out; }
}
export const uuid = (s: string) => { if (!/^[0-9a-f-]{36}$/i.test(s)) notFound(); return s; };
export const getNiches = cache(async () => { const { db } = await staff(); return must(await db.from("niches").select("*").order("created_at").order("name")) as Niche[]; });
export const getLead = cache(async (id: string) => {
  const { db } = await staff();
  const { data, error } = await db.from("leads").select("*").eq("id", uuid(id)).maybeSingle();
  if (error) throw new Error(error.message); if (!data) notFound();
  const niche = (await getNiches()).find((n) => n.id === data.niche_id) ?? null;
  return { lead: data as Lead, niche };
});
export async function getShares(col: "lead_id" | "report_id", id: string, kind: string) { const { db } = await staff(); return must(await db.from("shares").select("*").eq(col, id).eq("kind", kind).order("created_at", { ascending: false }).limit(10)) as Share[]; }
/** The playbook for one industry: what works for everyone, plus what is only for them. */
export async function getPlays(niche: string | null, stages?: PlayStage[]) {
  const { db } = await staff();
  return all<Play>((a, b) => { let q = db.from("playbook").select("*").eq("archived", false); q = niche && /^[0-9a-f-]{36}$/i.test(niche) ? q.or(`niche_id.is.null,niche_id.eq.${niche}`) : q.is("niche_id", null); if (stages) q = q.in("stage", stages); return q.order("position").order("id").range(a, b); });
}
