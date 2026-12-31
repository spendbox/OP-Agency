import { INDUSTRY_TESTS } from "@/lib/script";
import { NewNiche } from "@/components/NicheForms";
export default function Page() { return <><h1 className="text-3xl">New niche</h1><div className="mt-5 grid gap-6 lg:grid-cols-2"><section className="card"><NewNiche /></section><section className="card"><h2 className="text-xl">Before you choose it</h2><ol className="mt-3 list-decimal space-y-3 pl-5">{INDUSTRY_TESTS.map(([k, t, how]) => <li key={k}><strong>{t}:</strong> {how}</li>)}</ol></section></div></>; }
