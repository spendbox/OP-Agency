import { NewLead } from "@/components/LeadForms";
import { ImportLeads } from "@/components/ImportLeads";
import { getNiches } from "@/lib/data";
export default async function New({ searchParams }: { searchParams: Promise<{ niche?: string }> }) {
  const niches = (await getNiches()).filter((n) => !n.archived).map(({ id, name }) => ({ id, name })), { niche } = await searchParams;
  return <><h1 className="text-3xl">Add leads</h1><div className="mt-5 grid gap-6 lg:grid-cols-2"><section className="card h-fit"><h2 className="mb-4 text-xl">One business</h2><NewLead niches={niches} pick={niche} /></section><section className="card order-first h-fit"><h2 className="mb-4 text-xl">A whole list</h2><ImportLeads niches={niches} pick={niche} /></section></div></>;
}
