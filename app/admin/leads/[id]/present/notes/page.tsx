import { NotesWindow } from "@/components/Slides";
import { loadSettings } from "@/lib/auth";
import { aiAsked, aiNamed, fullAudit, topThree } from "@/lib/audit";
import { getLead } from "@/lib/data";
import { breakEven, money } from "@/lib/format";
export const metadata = { title: "My notes", robots: { index: false } };
export default async function Notes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { lead, niche } = await getLead(id), s = await loadSettings(), a = fullAudit(lead.audit), n = a.size * a.size;
  const area = a.area || lead.city || "your area", svc = a.keyword || niche?.content.service, r = a.biz[1].name, name = lead.contact.split(/\s+/)[0] || "", cover = breakEven(lead.discovery.profit, s.price), profit = Number((lead.discovery.profit ?? "").replace(/[$,\s]/g, ""));
  const notes = [
    [{ tip: "Before you show the slides", say: `Good morning${name && " " + name}, thank you for making time. I’ll show you three things: how you look on Google Maps across ${area}, what AI tools say when people ask for ${svc}, and the gap between you and ${r}.\nIf you like the plan, we can talk about working together. Is that fair?` }, { tip: "Their map, 4 minutes", say: `Each dot is a place where someone could be standing when they search for ${svc}. Green means you are in the top three. Red means you are far down the list.\nYou are in the top three at ${topThree(a.biz[0].ranks)} of ${n} points. What stands out to you?` }, { tip: "Pause. Let them say it.", say: "" }],
    [{ tip: "2 minutes", say: `This is the same search for ${r}. They are in the top three at ${topThree(a.biz[1].ranks)} of ${n}.` }],
    [{ tip: "4 minutes", say: "Three things explain most of it.\n" + a.gaps.map((g, i) => `${["First", "Second", "Third"][i]}: ${g.title}. ${g.evidence}`).join("\n") }],
    [{ tip: "3 minutes", say: `I asked ${aiAsked(a)} questions your customers would ask. ${r} was named in ${aiNamed(a, 1)}. You were named in ${aiNamed(a, 0)}.` }, { tip: "Then let them name the problem", say: "Of everything I’ve shown you, which one bothers you the most?" }, { tip: "Write down their exact words. Use them next.", say: "" }],
    [{ tip: "5 minutes. Read the list out.", say: "You said [their words]. So that is where we start. We rebuild your Google profile, build pages that match what people search for, and get you listed on the websites that AI tools read. These are the eight things we deliver in the first 30 days." }, { say: "I can’t promise you a position on Google. Nobody can, and Google doesn’t allow agencies to say it. What I can promise is the work, the dates, and this same map every month so you can see if it is moving. I’d judge it at 90 days, not at two weeks." }],
    [{ say: `The program is ${money(s.price)} a month.${cover ? ` At ${money(profit)} a customer, it pays for itself with ${cover} new customer${cover === 1 ? "" : "s"} a month.` : ""} Would you like us to start this week?` }, { tip: "Stop talking. Let them answer first, however long it takes.", say: "" }, ...(lead.split_offered ? [{ tip: "You switched this on: split the first month", say: `We can split the first month. ${money(s.deposit)} starts the work. The remaining ${money(s.price - s.deposit)} is due when everything on this checklist is delivered, and we go through it together on video by day 30. From month two it is ${money(s.price)} in advance. Would that make it easier to start?` }] : []), { tip: "If they say yes", say: "Great. I’ll send the agreement and the payment request while we’re still on this call. The 30 days start once the payment and the access are in. Which email should I use?" }],
  ];
  return <NotesWindow id={id} notes={notes} />;
}
