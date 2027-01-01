import { BulkMessages } from "@/components/Messages";
import { loadSettings, staff } from "@/lib/auth";
import { all, getNiches } from "@/lib/data";
import { today } from "@/lib/format";
import type { Lead } from "@/lib/types";
export default async function Page() {
  const { db } = await staff();
  const [leads, log, niches, s] = await Promise.all([
    all<Lead>((a, b) => db.from("leads").select("id,business,contact,email,phone,website,city,niche_id,stage,do_not_contact,facts,research,written").in("stage", ["new", "contacted"]).eq("do_not_contact", false).order("id").range(a, b)),
    all<{ lead_id: string; body: string }>((a, b) => db.from("activities").select("id,lead_id,body").eq("kind", "email").order("id").range(a, b)), getNiches(), loadSettings()]);
  const sent: Record<string, string[]> = {}; log.forEach((x) => (sent[x.lead_id] ??= []).push(x.body));
  return <><h1 className="text-3xl">Messages</h1><p className="mt-1 text-soft">Emails for leads you haven’t spoken to yet.</p><BulkMessages leads={leads} niches={niches} s={s} now={today()} sent={sent} /></>;
}
