import Link from "next/link";
import { CheckForm } from "./CheckForm";
import { Drive } from "./Drive";
import { ExampleMap } from "./ExampleMap";
import type { PublicSettings } from "@/lib/site";
import { faqList } from "@/lib/settings";
import { lines, safeUrl } from "@/lib/format";
import type { Niche } from "@/lib/types";
type N = Pick<Niche, "slug" | "name" | "content">;

export function Logo({ light }: { light?: boolean }) {
  return <span className={`font-sign inline-flex items-center gap-2 text-[1.45rem] font-extrabold ${light ? "text-white" : "text-sign"}`}>
    <svg viewBox="0 0 30 30" className="size-7" aria-hidden="true"><rect width="30" height="30" rx="7" fill={light ? "#fff" : "#00603c"} />{[8, 15, 22].flatMap((y) => [8, 15, 22].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={x === 15 && y === 15 ? 3.4 : 2} fill={x === 15 && y === 15 ? "#ffc72c" : light ? "#00603c" : "#fff"} />))}</svg>onepad</span>;
}
const DAYS: [string, string, string][] = [
  ["1", "We save your “before” map", "You add us as a manager on your Google profile. You stay the owner and we never ask for a password."],
  ["7", "Your Google profile is rebuilt", "Categories, services, description, hours and real photos. Every existing review gets a reply, and a review request is ready to send."],
  ["21", "Five new website pages", "Three for your main services and two for your main areas. You approve each one before it goes live."],
  ["28", "Your details match everywhere", "Listings corrected, local and trade websites asked to link to you, and clear answers added to the questions people ask AI tools."],
  ["30", "The same map, checked again", "We go through before and after with you on a video call."],
];

export function Landing({ s, niches, niche }: { s: PublicSettings; niches: N[]; niche?: N }) {
  const c = niche?.content ?? {}, service = c.service, faq = faqList(s.faq), services = lines(c.services), questions = lines(c.questions);
  const trade = niche?.name.toLowerCase(), source = safeUrl(c.job_source ?? "");
  const headline = niche ? c.headline || `Help more customers find your ${service ?? "business"}.` : s.headline;
  const intro = niche ? c.intro || `We help ${trade} show up when people nearby search on Google Maps and ask AI tools like ChatGPT.` : s.subhead;
  return (
    <main>
      <section className="dawn">
        <svg className="hills" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="1068" cy="372" r="62" fill="#fff3c9" /><path d="M0 450l130-62 150 44 170-90 190 84 160-50 180 62 220-70v332H0z" fill="#7fa58f" /><path d="M0 492c190-66 340 26 560-22s420-52 640 14v216H0z" fill="#3f7a5b" /><path d="M0 520c260-34 420 8 600-4s380-16 600 8v176H0z" fill="#1f5a3f" />
          <g fill="#123c2a">{[[70, 548, 1.5], [150, 534, 1], [255, 528, .8], [330, 524, .6], [860, 524, .6], [945, 528, .85], [1050, 536, 1.1], [1140, 552, 1.6]].map(([x, y, k]) => <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0-62l22 40H10l16 28H4v16h-8V6h-22l16-28h-12z" />)}</g></svg>
        <div className="lane" aria-hidden="true"><div /></div>
        <div className="wrap pt-8 pb-[13.5rem] sm:pt-12 sm:pb-[17rem] lg:pb-[19rem]"><div className="gantry mx-auto max-w-[56rem]">
          <span className="exit">{niche ? niche.name : "Google Maps and AI search"}</span>
          <div className="sign big-sign"><div className="px-5 py-8 sm:px-11 sm:py-12">
            <h1 className="text-[2.65rem] leading-[1] sm:text-[4.4rem] lg:text-[5.2rem]">{headline}</h1>
            <p className="mt-5 max-w-[40rem] text-[1.08rem] sm:text-[1.25rem]">{intro}</p>
            <div className="mt-7 flex flex-wrap gap-3"><a href="#check" className="btn btn-go min-h-13 px-6 text-[1.12rem]">Get a free map check</a><a href="#drive" className="btn min-h-13 border-white/80 bg-transparent px-5 text-[1.05rem] hover:bg-sign-deep">Take the drive</a></div>
          </div></div>
        </div></div>
      </section>

      <section id="drive" className="night scroll-mt-16 overflow-hidden"><div className="wrap py-16 sm:py-24"><Drive service={service} /></div></section>

      <section className="bg-caution text-ink"><div className="wrap grid items-center gap-9 py-16 sm:py-24 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <div><h2 className="text-[2.3rem] sm:text-[3.4rem]">Now see the whole county at once.</h2>
          <p className="mt-5 max-w-[32rem] text-[1.1rem]">This is the map check. We search from dozens of spots and mark where you come up. Green means you’re one of the first three names. Red means they probably never saw you.</p>
          <p className="mt-4 max-w-[32rem] text-[1.1rem] font-bold">Switch to Business B to see a company that shows up nearly everywhere.</p></div>
        <ExampleMap service={service} />
      </div></section>

      <section className="wrap py-16 sm:py-24">
        <h2 className="max-w-[44rem] text-[2.3rem] sm:text-[3.4rem]">Three places decide who gets the call. We work on all of them.</h2>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <article className="flex flex-col overflow-hidden rounded-2xl bg-sign text-white"><div className="p-6 pb-7"><h3 className="text-[1.7rem]">Google Maps</h3><p className="mt-2 text-white/90">We rebuild your Google profile, set up review requests and answer every review.</p></div>
            <div className="mt-auto ml-6 rounded-tl-2xl bg-white p-5 text-ink" aria-hidden="true"><b className="text-lg">Your business</b>{["Main category fixed", "Services filled in", "New job photos", "Every review answered"].map((x) => <span key={x} className="mt-2.5 flex items-center gap-2.5 text-[.95rem]"><svg viewBox="0 0 20 20" className="size-5 shrink-0"><circle cx="10" cy="10" r="10" fill="#087f45" /><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#fff" strokeWidth="2.4" /></svg>{x}</span>)}</div></article>
          <article className="flex flex-col overflow-hidden rounded-2xl bg-[#b9dbe6]"><div className="p-6 pb-7"><h3 className="text-[1.7rem]">Your website</h3><p className="mt-2">We write a page for each main service and area, so Google can match you to what people search for.</p></div>
            <div className="mt-auto ml-6 overflow-hidden rounded-tl-2xl bg-white" aria-hidden="true"><div className="flex gap-1.5 bg-ink px-4 py-3">{[0, 1, 2].map((x) => <i key={x} className="size-2.5 rounded-full bg-white/50" />)}</div><div className="space-y-2 p-5">{(services.length ? services.slice(0, 3) : ["Main service", "Second service", "Third service"]).concat("Towns you serve").map((x, i) => <span key={x} className={`block rounded-md px-3 py-2 text-[.95rem] font-semibold ${i === 3 ? "bg-caution" : "bg-[#e8f3f6]"}`}>{x}</span>)}</div></div></article>
          <article className="flex flex-col overflow-hidden rounded-2xl bg-ink text-white"><div className="p-6 pb-7"><h3 className="text-[1.7rem]">AI answers</h3><p className="mt-2 text-white/85">We check what AI tools like ChatGPT say about your trade, then work to get you onto the websites they read.</p></div>
            <div className="mt-auto space-y-3 p-6 pt-0" aria-hidden="true"><p className="ml-8 rounded-2xl rounded-br-sm bg-caution px-4 py-3 font-semibold text-ink">{questions[0] || "Who should I call near me?"}</p><p className="mr-8 rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-ink">Here are three local companies people recommend: <span className="mt-2 block space-y-2">{["w-4/5", "w-3/5", "w-2/3"].map((w, i) => <i key={w} className={`block h-3 rounded-full ${w} ${i ? "bg-[#d5dfd8]" : "bg-sign"}`} />)}</span></p></div></article>
        </div>
      </section>

      {niche ? (services.length > 0 || c.job_value || questions.length > 0) && (
        <section className="bg-paper py-14 sm:py-20"><div className="wrap grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>{c.job_value && <><h2 className="text-[1.95rem] sm:text-[2.4rem]">What one more job is worth</h2><p className="mt-4 text-[1.06rem]">{c.job_value}</p>{source && <p className="hint mt-2">Typical price from <a className="link" href={source} rel="nofollow noopener" target="_blank">{new URL(source).hostname.replace("www.", "")}</a>. Yours may differ.</p>}</>}
            {services.length > 0 && <><h3 className="mt-8 text-xl">Work we can help you win</h3><ul className="mt-3 flex flex-wrap gap-2">{services.map((x) => <li key={x} className="rounded-lg border border-line bg-white px-3 py-1.5 font-semibold">{x}</li>)}</ul></>}</div>
          {questions.length > 0 && <div><h2 className="text-[1.95rem] sm:text-[2.4rem]">Questions your customers ask</h2><p className="mt-4 text-[1.06rem]">People type these into Google and ask them out loud to AI tools. We check who gets named.</p>
            <ul className="mt-5 space-y-3">{questions.map((q) => <li key={q} className="rounded-2xl rounded-bl-sm border border-line bg-white px-4 py-3 font-semibold">{q}</li>)}</ul></div>}
        </div></section>
      ) : niches.length > 0 && (
        <section className="bg-paper py-14 sm:py-20"><div className="wrap">
          <h2 className="text-[2.2rem] sm:text-[3rem]">Who we help</h2>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{niches.map((n) => <li key={n.slug}><Link href={`/${n.slug}`} className="sign block h-full transition hover:bg-sign-deep"><div className="flex h-full items-center justify-between gap-4 px-4 py-5"><span className="font-sign text-[1.35rem] leading-tight font-extrabold">{n.name}</span><svg viewBox="0 0 24 24" className="size-7 shrink-0" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.4" /></svg></div></Link></li>)}</ul>
        </div></section>
      )}

      <section id="how" className="scroll-mt-16 overflow-hidden bg-[#dfe9d6]"><div className="wrap py-16 sm:py-24">
        <h2 className="text-[2.3rem] sm:text-[3.4rem]">The first 30 days</h2>
        <p className="mt-4 max-w-[38rem] text-[1.1rem]">You know what gets done and by when. The clock starts once we have access to your Google profile.</p>
        <ol className="route mt-10 space-y-9 lg:space-y-0">
          {DAYS.map(([d, t, x]) => <li key={d} className="relative grid grid-cols-[78px_1fr] gap-4 lg:block">
            <span className="font-sign relative flex h-[84px] w-[78px] flex-col items-center justify-center rounded-xl border-[3px] border-white bg-sign text-white shadow-[0_0_0_4px_#00603c]"><span className="text-[.8rem] font-bold">DAY</span><span className="text-[2.2rem] leading-none font-extrabold">{d}</span></span>
            <div className="lg:mt-[5.6rem]"><h3 className="text-[1.35rem]">{t}</h3><p className="mt-2 text-[#3d5046]">{x}</p></div></li>)}
        </ol>
      </div></section>

      <section id="check" className="scroll-mt-16 bg-sign text-white"><div className="wrap grid gap-8 py-16 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-24">
        <div><h2 className="text-[2.6rem] sm:text-[4rem]">See where you show up. Free.</h2>
          <p className="mt-4 text-[1.08rem] text-white/95">Tell us about your business. We’ll check your main service from different places across your area and show you your own map on a 15-minute call.</p>
          {s.booking_url && <p className="mt-5">Want to pick a time now? <a className="font-bold underline underline-offset-4" href={s.booking_url} rel="noopener" target="_blank">Book a call</a></p>}</div>
        <CheckForm niches={niches} slug={niche?.slug} />
      </div></section>

      {faq.length > 0 && <section className="wrap py-14 sm:py-20"><h2 className="text-[2.2rem] sm:text-[3rem]">Good questions</h2>
        <div className="mt-6 divide-y divide-line border-y border-line">{faq.map((f, i) => <details key={f.q} open={i === 0} className="group py-4"><summary className="flex min-h-11 list-none items-center justify-between gap-4 text-[1.12rem] font-bold [&::-webkit-details-marker]:hidden">{f.q}<span className="text-2xl text-sign transition group-open:rotate-45" aria-hidden="true">+</span></summary><p className="max-w-[46rem] pb-2 text-soft">{f.a}</p></details>)}</div></section>}
    </main>
  );
}
export function Header() {
  return <header className="sticky top-0 z-20 border-b border-line bg-white"><div className="wrap flex h-16 items-center justify-between gap-3"><Link href="/" aria-label="Onepad home"><Logo /></Link>
    <nav className="flex items-center gap-5 font-semibold"><Link href="/#how" className="hidden sm:block">How it works</Link><Link href="/about" className="hidden sm:block">About</Link><Link href="/contact" className="hidden sm:block">Contact</Link><a href="#check" className="btn btn-go">Free map check</a></nav></div></header>;
}
export function Footer({ s, niches }: { s: PublicSettings; niches: N[] }) {
  return <footer className="bg-ink text-white/90"><div className="wrap grid gap-8 py-12 sm:grid-cols-3">
    <div><Logo light /><p className="mt-3 text-sm whitespace-pre-line">{s.postal_address}</p>{s.email && <p className="mt-2 text-sm"><a className="underline" href={`mailto:${s.email}`}>{s.email}</a></p>}</div>
    <nav aria-label="Who we help" className="flex flex-col gap-1 text-sm">{niches.map((n) => <Link key={n.slug} href={`/${n.slug}`} className="py-1.5 hover:underline">{n.name}</Link>)}</nav>
    <nav aria-label="Company" className="flex flex-col gap-1 text-sm">{[["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([h, t]) => <Link key={h} href={h} className="py-1.5 hover:underline">{t}</Link>)}<a className="py-1.5 hover:underline" href="https://support.google.com/business/answer/7353941" rel="noopener" target="_blank">Google’s notice on working with a third party</a></nav>
  </div></footer>;
}
