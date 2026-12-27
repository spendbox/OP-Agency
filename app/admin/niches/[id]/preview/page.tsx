import { notFound } from "next/navigation";
import { Footer, Header, Landing } from "@/components/Site";
import { loadSettings } from "@/lib/auth";
import { getNiches } from "@/lib/data";
export default async function Preview({ params }: { params: Promise<{ id: string }> }) { const { id } = await params, niches = await getNiches(), n = niches.find((x) => x.id === id); if (!n) notFound(); const s = await loadSettings(), live = niches.filter((x) => x.published); return <><p className="bg-caution p-2 text-center font-bold">Preview. This page isn’t on your website yet.</p><Header /><Landing s={s} niches={live} niche={n} /><Footer s={s} niches={live} /></>; }
