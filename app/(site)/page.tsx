import { Landing } from "@/components/Site";
import { publicNiches, publicSettings } from "@/lib/site";
export const metadata = { alternates: { canonical: "/" } };
export default async function Home() { const [s, niches] = await Promise.all([publicSettings(), publicNiches()]); return <Landing s={s} niches={niches} />; }
