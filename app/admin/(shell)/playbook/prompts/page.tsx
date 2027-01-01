import Link from "next/link";
import { Copy } from "@/components/ui";
import { loadSettings } from "@/lib/auth";
import { getNiches } from "@/lib/data";
import { gapPrompt, nichePrompt } from "@/lib/prompts";
export default async function Prompts() {
  const known = (await getNiches()).map((n) => n.name), list: [string, string, string][] = [
    ["Choose a niche", "Finds and tests 10 industries against the five checks. The industries already in the playbook are left out. Turn on web search or deep research first. Then confirm the searches in Google Keyword Planner.", nichePrompt(known)],
    ["Find the gaps for one business", "Makes two PDF files: one to attach to Email 1, and a team list of what to check first, which is never sent. Open a lead, then Gap check, to get this filled in.", gapPrompt({}, await loadSettings())]];
  return <><Link href="/admin/playbook" className="link inline-flex min-h-9 items-center text-sm">Playbook</Link><h1 className="text-3xl">AI prompts</h1><p className="mt-2 text-soft">Paste into ChatGPT or Claude. Check every link before using a fact.</p>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">{list.map(([t, how, p]) => <section key={t} className="card h-fit"><h2 className="text-xl">{t}</h2><p className="mt-1">{how}</p><div className="mt-3"><Copy text={p} className="btn">Copy the prompt</Copy></div><p className="mt-4 max-h-[32rem] overflow-y-auto rounded-lg bg-paper p-3 text-sm break-words whitespace-pre-line">{p}</p></section>)}</div></>;
}
