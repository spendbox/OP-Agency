import Link from "next/link";
import { StagePick } from "@/components/LeadForms";
import { Tabs } from "@/components/Tabs";
import { getLead } from "@/lib/data";
import { safeUrl } from "@/lib/format";
export default async function LeadLayout({ params, children }: { params: Promise<{ id: string }>; children: React.ReactNode }) {
  const { id } = await params, { lead, niche } = await getLead(id), web = safeUrl(lead.website);
  return <div className="relative"><Link href="/admin/leads" className="link back">All leads</Link>
    <div className="flex flex-wrap items-start justify-between gap-3 max-lg:mt-1.5"><div className="min-w-0"><h1 className="text-[1.75rem] break-words">{lead.business}</h1><p className="text-soft">{[lead.city, niche?.name].filter(Boolean).join(", ")}</p>{lead.do_not_contact && <span className="tag tag-bad mt-1">Do not contact</span>}</div>
      <div className="flex w-full items-start gap-2 max-lg:[&>.btn]:flex-1 max-lg:[&>.btn]:px-2 lg:w-auto lg:flex-wrap">{lead.phone && !lead.do_not_contact && <a className="btn btn-quiet" href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`}>Call</a>}{web && <a className="btn btn-quiet" href={web} target="_blank" rel="noopener noreferrer">Website</a>}<a className="btn btn-quiet" target="_blank" rel="noopener noreferrer" href={safeUrl(lead.info?.map ?? "") || `https://www.google.com/maps/search/${encodeURIComponent(`${lead.business} ${lead.city}`)}`}>Maps</a><StagePick id={id} stage={lead.stage} /></div></div>
    <Tabs base={`/admin/leads/${id}`} items={[["", "Overview"], ["/gaps", "1. Gap check"], ["/messages", "2. Emails"], ["/call", "3. First call"], ["/second", "4. Second call"], ["/proposal", "Proposal"], ["/agreement", "Agreement"]]} /><div className="mt-5">{children}</div></div>;
}
