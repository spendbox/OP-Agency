import { WelcomeForm } from "@/components/AuthForms";
export const metadata = { title: "Choose your password", robots: { index: false }, referrer: "same-origin" as const };
export default async function Welcome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) { const q = await searchParams; return <WelcomeForm token={String(q.token ?? "")} type={String(q.type ?? "recovery")} />; }
