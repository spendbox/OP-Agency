import Link from "next/link";
import { ProposalEditor, WinBox } from "@/components/ProposalForms";
import { ProposalView } from "@/components/DocViews";
import { Shares } from "@/components/Shares";
import { proposalPrice } from "@/lib/settings";
import { loadSettings, staff } from "@/lib/auth";
import { fullAudit } from "@/lib/audit";
import { getLead, getShares } from "@/lib/data";
import { niceDate } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { lead } = await getLead(id), s = await loadSettings(), { db } = await staff(), a = fullAudit(lead.audit), { data: client } = await db.from("clients").select("id").eq("lead_id", id).maybeSingle();
  const d = lead.discovery, start = { goal: d.service ? `You want more ${d.service.replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase()).replace(/[.\s]+$/, "")}${d.capacity ? `, and you could take on ${d.capacity} more a month` : ""}.` : "", plan: "" };
  return <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]"><div className="space-y-5">{lead.proposal.accepted_at && <p className="rounded-xl bg-sign-pale p-4"><strong>{lead.proposal.accepted_name} said yes</strong> on {niceDate(lead.proposal.accepted_at)}. Send the agreement and payment request.</p>}
    {client ? <Link className="btn w-full" href={`/admin/clients/${client.id}`}>Open the client</Link> : <WinBox lead={lead} />}<ProposalEditor lead={lead} start={start} /><Shares kind="proposal" target={id} shares={await getShares("lead_id", id, "proposal")} now={Date.now()} /></div>
    <section className="card p-6" aria-label="Preview"><ProposalView x={{ business: lead.business, contact: lead.contact, p: lead.proposal, gaps: a.gaps, ...proposalPrice(lead.proposal, s), split: lead.split_offered }} /></section></div>;
}
