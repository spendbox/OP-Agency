import { Call } from "@/components/Call";
import { loadSettings } from "@/lib/auth";
import { getLead } from "@/lib/data";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { lead, niche } = await getLead((await params).id); return <Call lead={lead} s={await loadSettings()} service={niche?.content.service ?? ""} />; }
