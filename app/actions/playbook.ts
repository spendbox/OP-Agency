"use server";
import { revalidatePath } from "next/cache";
import { loadSettings, staff } from "@/lib/auth";
import { today } from "@/lib/format";
import { INDUSTRY_STATUS, splitTalk, STAGE_KEYS, toStored } from "@/lib/script";
import type { Industry, PlayKind, PlayStage } from "@/lib/types";
import type { Result } from "./leads";
const bad = (message: string): Result => ({ ok: false, message }), FAIL = "That didn’t save. Please try again.";
const str = (v: unknown, max = 4000) => String(v ?? "").trim().slice(0, max);
const UUID = /^[0-9a-f-]{36}$/i, KINDS = ["check", "say", "ask", "answer"];
const fresh = (message?: string): Result => { revalidatePath("/admin", "layout"); return { ok: true, message }; };

export async function savePlay(id: string | null, place: { stage: PlayStage; kind: PlayKind }, _: Result | null, f: FormData): Promise<Result> {
  const { db } = await staff(), s = await loadSettings();
  if (!STAGE_KEYS.includes(place.stage) || !KINDS.includes(place.kind)) return bad(FAIL);
  const title = str(f.get("title"), 200), niche = str(f.get("niche_id")), words = { body: toStored(str(f.get("body"))), tip: toStored(str(f.get("tip"), 1500)) };
  if (!title) return bad("Fill in the first box.");
  if (["say", "ask"].includes(place.kind) && !words.body.text) return bad("Add the words to say.");
  const unknown = [...words.body.unknown, ...words.tip.unknown];
  if (unknown.length) return bad(`${unknown[0]} isn’t one of the words that fill themselves in. Pick one from the list, or take off the brackets.`);
  if (splitTalk(`${title}\n${words.body.text}\n${words.tip.text}`, s)) return bad("The split first month can’t be written here. It shows on a call by itself, once you switch it on for that lead.");
  const row: Record<string, unknown> = { title, body: words.body.text, tip: words.tip.text, niche_id: UUID.test(niche) ? niche : null, updated_at: new Date().toISOString() };
  const after = str(f.get("after"));
  if (after !== "keep") {
    const kinds = place.kind === "say" || place.kind === "ask" ? ["say", "ask"] : [place.kind];
    const { data, error } = await db.from("playbook").select("id,position").eq("stage", place.stage).in("kind", kinds).order("position"); if (error) return bad(FAIL);
    const list = data.filter((x) => x.id !== id), at = after === "first" ? -1 : UUID.test(after) ? list.findIndex((x) => x.id === after) : list.length - 1;
    const lo = list[at]?.position ?? 0, hi = list[at + 1]?.position ?? lo + 20; row.position = (lo + hi) / 2;
  }
  const r = id ? await db.from("playbook").update(row).eq("id", id).select("id") : await db.from("playbook").insert({ ...row, ...place }).select("id");
  return r.error || !r.data?.length ? bad(FAIL) : fresh("Saved.");
}
export async function hidePlay(id: string, archived: boolean): Promise<Result> {
  const { db } = await staff(), { data, error } = await db.from("playbook").update({ archived }).eq("id", id).select("id");
  return error || !data?.length ? bad(FAIL) : fresh();
}
/** Someone asked something we had no answer to. Keeps it on the lead and puts it in the playbook to be answered. */
export async function addQuestion(lead: string, stage: PlayStage, question: string): Promise<Result> {
  const { db } = await staff(), title = str(question, 200);
  if (!title) return bad("Write what they asked.");
  if (!STAGE_KEYS.includes(stage)) return bad(FAIL);
  const { data: l } = await db.from("leads").select("niche_id").eq("id", lead).maybeSingle(); if (!l) return bad("Lead not found.");
  const { data: same } = await db.from("playbook").select("id").eq("kind", "answer").ilike("title", title.replace(/[\\%_]/g, "\\$&")).limit(1);
  await db.from("activities").insert({ lead_id: lead, kind: "note", body: `They asked: ${title}` });
  if (same?.length) return fresh("That one is already in the playbook. It’s noted on this lead.");
  const { data: last } = await db.from("playbook").select("position").eq("stage", stage).eq("kind", "answer").order("position", { ascending: false }).limit(1);
  const { error } = await db.from("playbook").insert({ stage, kind: "answer", title, niche_id: l.niche_id, position: (last?.[0]?.position ?? 0) + 10 });
  return error ? bad(FAIL) : fresh("Saved. It’s waiting for an answer in the playbook.");
}
export async function tickCheck(lead: string, play: string, on: boolean): Promise<Result> {
  const { db } = await staff(); if (!UUID.test(play)) return bad(FAIL);
  const { data: l } = await db.from("leads").select("checks").eq("id", lead).maybeSingle(); if (!l) return bad("Lead not found.");
  const { [play]: _, ...rest } = (l.checks ?? {}) as Record<string, string>;
  const { error } = await db.from("leads").update({ checks: on ? { ...rest, [play]: today() } : rest }).eq("id", lead);
  return error ? bad(FAIL) : fresh();
}
export async function saveIndustry(id: string, v: Industry): Promise<Result> {
  const { db } = await staff(), { data: n } = await db.from("niches").select("published").eq("id", id).maybeSingle(); if (!n) return bad(FAIL);
  const status = INDUSTRY_STATUS.some(([k]) => k === v.status) ? v.status! : "idea", out = status === "rejected";
  if (out && n.published) return bad("Its page is still on your website. Take the page off under Niches first, then reject it.");
  const sales = { status, ...Object.fromEntries((["job", "covers", "reviews", "agencies", "note", "source"] as const).map((k) => [k, str(v[k], k === "note" ? 2000 : 400)])), ...Object.fromEntries((["value", "crowd", "maps", "demand", "supply"] as const).map((k) => [k, v[k] === "yes" ? "yes" : ""])) };
  const { error } = await db.from("niches").update({ sales, archived: out }).eq("id", id);
  return error ? bad(FAIL) : fresh();
}
