import Link from "next/link";
import { notFound } from "next/navigation";
import { Strip } from "@/components/Phone";
import { AddPlay, PlayItem, type N } from "@/components/Playbook";
import { staff } from "@/lib/auth";
import { getNiches, getPlays, must } from "@/lib/data";
import { STAGE_INFO, STAGE_KEYS } from "@/lib/script";
import type { Play, PlayStage } from "@/lib/types";
const LISTS: Record<string, [string, string]> = { open: ["Needs an answer", "Nothing is waiting for an answer."], removed: ["Removed", "Nothing has been removed."], find: ["Search", "Nothing found. Try fewer words."] };
export default async function Page({ params, searchParams }: { params: Promise<{ stage: string }>; searchParams: Promise<{ i?: string; q?: string }> }) {
  const { stage } = await params, { i, q } = await searchParams, { db } = await staff(), niches = await getNiches(), names: N[] = niches.map(({ id, name }) => ({ id, name })), home = <Link href="/admin/playbook" className="link back">Playbook</Link>;
  if (LISTS[stage]) {
    const text = (q ?? "").replace(/[^\p{L}\p{N}\s'’-]/gu, "").trim().slice(0, 60); let l = db.from("playbook").select("*").eq("archived", stage === "removed").order("stage").order("position").limit(200);
    if (stage === "open") l = l.eq("kind", "answer").eq("body", ""); if (stage === "find") for (const w of text.split(/\s+/).filter(Boolean)) l = l.or(["title", "body", "tip"].map((c) => `${c}.ilike."%${w.replace(/['’]/g, "_")}%"`).join(","));
    const items = stage === "find" && !text ? [] : (must(await l) as Play[]);
    return <>{home}<h1 className="text-3xl">{LISTS[stage][0]}{text && `: ${text}`}</h1>{items.length ? <ul className="card mt-5 divide-y divide-line p-0">{items.map((x) => <PlayItem key={x.id} x={x} niches={names} order={[]} where={STAGE_INFO[x.stage][0]} />)}</ul> : <p className="card mt-5">{LISTS[stage][1]}</p>}</>;
  }
  if (!STAGE_KEYS.includes(stage as PlayStage)) notFound();
  const k = stage as PlayStage, pick = niches.find((n) => n.id === i), items = await getPlays(pick?.id ?? null, [k]), open = niches.filter((n) => !n.archived || n.id === i);
  const part = (title: string, hint: string, kinds: Play["kind"][], add: Play["kind"][]) => { const l = items.filter((x) => kinds.includes(x.kind)), order = l.map((x) => ({ id: x.id, name: x.title })); return <section id={kinds[0]} className="mt-7 scroll-mt-30"><h2 className="text-xl">{title}</h2><p className="hint">{hint}</p>{l.length > 0 && <ul className="card mt-3 divide-y divide-line p-0">{l.map((x, n) => <PlayItem key={x.id} x={x} n={kinds.includes("answer") ? undefined : n + 1} niches={names} order={order} />)}</ul>}<div className="flex flex-wrap gap-x-2">{add.map((a) => <AddPlay key={a} stage={k} kind={a} niche={pick?.id ?? ""} niches={names} order={order} />)}</div></section>; };
  return <>{home}<h1 className="text-3xl">{STAGE_INFO[k][0]}</h1><p className="mt-1 text-soft">{STAGE_INFO[k][1]}</p>
    <Strip aria-label="Steps" className="tabs -mx-4 mt-4 flex gap-1 overflow-x-auto border-b border-line px-4 lg:mx-0 lg:px-0">{STAGE_KEYS.map((x) => <Link key={x} href={`/admin/playbook/${x}${pick ? `?i=${pick.id}` : ""}`} aria-current={x === k ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center border-b-4 px-3 font-semibold ${x === k ? "border-sign text-sign" : "border-transparent text-soft"}`}>{STAGE_INFO[x][0]}</Link>)}</Strip>
    <Strip aria-label="Industry" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">{[{ id: "", name: "Every industry" }, ...open].map((n) => { const on = (pick?.id ?? "") === n.id; return <Link key={n.id} href={`/admin/playbook/${k}${n.id ? `?i=${n.id}` : ""}`} aria-current={on ? "true" : undefined} className={`flex min-h-11 shrink-0 items-center rounded-lg border px-3 text-sm font-semibold ${on ? "border-sign bg-sign text-white" : "border-line bg-white"}`}>{n.name}</Link>; })}</Strip><p className="hint mt-2">{pick ? `Everything you’d use with ${pick.name.toLowerCase()}. Yellow tags are only for them.` : "These work for any industry. Choose one to see its own questions too."}</p>
    {k !== "audit" && <nav aria-label="On this page" className="mt-3 grid grid-cols-3 gap-2 lg:hidden">{[["check", "Checklist"], ["say", "Script"], ["answer", "Questions"]].map(([h, t]) => <a key={h} href={`#${h}`} className="btn btn-quiet px-2 text-sm">{t}</a>)}</nav>}
    {part("Checklist", "Tick these off on each lead.", ["check"], ["check"])}{k !== "audit" && part("Script", "In the order you say it.", ["say", "ask"], ["ask", "say"])}{k !== "audit" && part("What they may ask", "And what you can answer.", ["answer"], ["answer"])}</>;
}
