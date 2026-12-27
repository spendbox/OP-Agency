import "server-only";
import { notFound } from "next/navigation";
import { staff } from "./auth";
import { fullAudit } from "./audit";
import { uuid } from "./data";
import type { Client, Lead, Report } from "./types";
export async function getReport(id: string) {
  const { db } = await staff(), { data, error } = await db.from("reports").select("*, clients(*, leads(*))").eq("id", uuid(id)).maybeSingle();
  if (error) throw new Error(error.message); if (!data) notFound();
  const { clients, ...report } = data as Report & { clients: Client & { leads: Lead } };
  return { report: report as Report, client: clients, lead: clients.leads, before: fullAudit(clients.leads.audit, [clients.business]) };
}
