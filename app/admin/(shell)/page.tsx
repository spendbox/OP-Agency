import Link from "next/link";
import { loadSettings, staff } from "@/lib/auth";
import { all, getNiches, must } from "@/lib/data";
import { addDays, addWorkingDays, daysBetween, niceDate, today } from "@/lib/format";
import { stageName, type Client, type Lead, type Task } from "@/lib/types";
export default async function Today() {
  const { db, me, owner } = await staff(), now = today();
  const [s, niches, due, clients, tasks, fresh, late, pub] = await Promise.all([
    loadSettings(), getNiches(),
    db.from("leads").select("id,business,phone,stage,next_action,next_action_on,video_call_at,source").eq("do_not_contact", false).not("stage", "in", "(won,lost)").lte("next_action_on", now).order("next_action_on").limit(100).then(must),
    db.from("clients").select("*").then(must), all<Task>((a, b) => db.from("tasks").select("*").is("done_on", null).order("id").range(a, b)),
    db.from("leads").select("id", { count: "exact", head: true }).eq("stage", "new").is("next_action_on", null).eq("do_not_contact", false),
    owner ? db.from("payments").select("id", { count: "exact", head: true }).is("paid_on", null).lte("due_on", now) : null,
    db.from("leads").select("id", { count: "exact", head: true }),
  ]);
  const cs = clients as Client[], leads = due as Lead[];
  const work = tasks.flatMap((t) => { const c = cs.find((x) => x.id === t.client_id); if (!c?.started_on || c.status !== "active") return [];
    const by = t.sent_on ? addWorkingDays(t.sent_on, 3) : addDays(c.started_on, (t.month - 1) * 30 + t.day - 1); return by <= addDays(now, 2) ? [{ ...t, c, by }] : []; }).sort((a, b) => a.by.localeCompare(b.by));
  const waiting = cs.filter((c) => !c.started_on && c.status === "active"), won = cs.length, left = s.target_start ? s.target_days - daysBetween(s.target_start, now) : null;
  const setup = [!s.your_name && "your name", !s.postal_address && "your postal address", !s.email && "a contact email"].filter(Boolean);
  const when = (d: string) => (d < now ? <span className="tag tag-bad">{daysBetween(d, now)} day{daysBetween(d, now) === 1 ? "" : "s"} late</span> : d === now ? <span className="tag tag-warn">Today</span> : <span className="tag tag-dim">{niceDate(d)}</span>);
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">{me.name ? `Hello, ${me.name.split(" ")[0]}` : "Today"}</h1><Link href="/admin/leads/new" className="btn">Add a lead</Link></div>
    <section className="mt-5 rounded-xl bg-sign p-4 text-white sm:p-5" aria-label="Progress"><div className="flex flex-wrap items-end justify-between gap-2"><p className="font-sign text-2xl font-extrabold">{won} of {s.target_clients} clients</p><p className="text-sm">{left === null ? (owner ? <Link className="underline" href="/admin/settings">Set the day your 90 days start</Link> : "") : left >= 0 ? `${left} days left` : `Target date passed ${-left} days ago`}</p></div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">{Array.from({ length: Math.min(s.target_clients, 40) }, (_, i) => <span key={i} className={`h-3 flex-1 rounded-sm ${i < won ? "bg-caution" : "bg-white/25"}`} />)}</div></section>
    {owner && setup.length > 0 && <p className="mt-4 rounded-lg bg-[#fff1c9] p-3">Add {setup.join(", ")} in <Link className="link" href="/admin/settings">Settings</Link>. Your emails stay blocked until then.</p>}
    {!!late?.count && <p className="mt-4 rounded-lg bg-[#fff1c9] p-3">{late.count} payment{late.count === 1 ? " is" : "s are"} due. <Link className="link" href="/admin/sales">See payments</Link></p>}
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section><h2 className="text-xl">Calls and follow-ups</h2>
        {leads.length ? <ul className="card mt-3 divide-y divide-line p-0">{leads.map((l) => <li key={l.id} className="flex items-center gap-3 p-3"><Link href={`/admin/leads/${l.id}`} className="min-w-0 flex-1"><strong className="block truncate">{l.business}</strong><span className="block text-sm text-soft">{l.next_action || stageName(l.stage)}{l.stage === "video_booked" && l.video_call_at ? `, ${l.video_call_at}` : ""}</span></Link>{when(l.next_action_on!)}{l.phone && <a className="btn btn-quiet px-3" href={`tel:${l.phone.replace(/[^+\d]/g, "")}`} aria-label={`Call ${l.business}`}>Call</a>}</li>)}</ul>
          : <div className="card mt-3">{pub.count ? "Nothing is due. " : "No leads yet. "}{fresh.count ? <Link className="link" href="/admin/leads?stage=new">{fresh.count} new lead{fresh.count === 1 ? "" : "s"} ready to contact</Link> : <Link className="link" href="/admin/leads/new">Add or import leads</Link>}</div>}</section>
      <section><h2 className="text-xl">Client work</h2>
        {work.length || waiting.length ? <ul className="card mt-3 divide-y divide-line p-0">{waiting.map((c) => <li key={c.id}><Link className="flex items-center gap-3 p-3" href={`/admin/clients/${c.id}`}><span className="min-w-0 flex-1"><strong className="block truncate">{c.business}</strong><span className="text-sm text-soft">Start the 30 days once payment and access are in</span></span><span className="tag tag-warn">Not started</span></Link></li>)}
          {work.map((t) => <li key={t.id}><Link className="flex items-center gap-3 p-3" href={`/admin/clients/${t.c.id}#t-${t.id}`}><span className="min-w-0 flex-1"><strong className="block">{t.title}</strong><span className="text-sm text-soft">{t.c.business}{t.sent_on ? ", waiting for approval" : ""}</span></span>{when(t.by)}</Link></li>)}</ul>
          : <p className="card mt-3">{won ? "No client work is due in the next two days." : "Client checklists appear here when you win your first client."}</p>}</section>
    </div>
    {!niches.some((n) => n.published) && <p className="mt-6">No niche pages are on your website. <Link className="link" href="/admin/niches">Publish one</Link></p>}
  </>;
}
