"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { staff } from "@/lib/auth";
import { AGREEMENT_KEYS } from "@/lib/agreement";
import { mergeSettings } from "@/lib/settings";
import type { Agreement } from "@/lib/types";
import type { Result } from "./leads";
const bad = (message: string): Result => ({ ok: false, message }), FAIL = "That didn’t save. Please try again.";
const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);

export async function saveAgreement(id: string, a: Agreement): Promise<Result> {
  const { db } = await staff();
  const { data: cur } = await db.from("leads").select("proposal").eq("id", id).maybeSingle();
  if (!cur) return bad(FAIL);
  const agreement = Object.fromEntries(AGREEMENT_KEYS.map((k) => [k, str(a?.[k], k === "other" || k === "ending" ? 5000 : 400)]));
  const { data, error } = await db.from("leads").update({ proposal: { ...cur.proposal, agreement } }).eq("id", id).select("id");
  if (error || !data?.length) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
/** Adds, changes or removes a place to be paid. Owner only: here, and again in the database rules for settings. */
export async function saveAccount(id: string, name: string, details: string, remove = false): Promise<Result & { id?: string }> {
  const { db, owner } = await staff();
  if (!owner) return bad("Only the owner can change where clients pay.");
  const { data: cur } = await db.from("settings").select("data").eq("id", 1).single();
  if (!cur) return bad(FAIL);
  const list = mergeSettings(cur.data).accounts, old = list.find((x) => x.id === id), row = { id: old?.id ?? randomUUID(), name: str(name, 80).trim() || "Main account", details: str(details, 1000).trim() };
  if (!remove && !row.details) return bad("Type the account details first.");
  if (!old && list.length >= 20) return bad("That’s the most accounts you can keep. Remove one first.");
  const accounts = remove ? list.filter((x) => x.id !== id) : old ? list.map((x) => (x.id === id ? row : x)) : [...list, row];
  const { data, error } = await db.from("settings").update({ data: { ...cur.data, accounts }, updated_at: new Date().toISOString() }).eq("id", 1).select("id");
  if (error || !data?.length) return bad(FAIL);
  revalidatePath("/admin", "layout");
  return { ok: true, message: remove ? "Removed." : "Account saved.", id: remove ? "" : row.id };
}
