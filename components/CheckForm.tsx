"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { requestCheck } from "@/app/actions/public";
export function CheckForm({ niches, slug }: { niches: { slug: string; name: string }[]; slug?: string }) {
  const [res, act, busy] = useActionState(requestCheck, null), [t, setT] = useState(""), done = useRef<HTMLDivElement>(null);
  useEffect(() => setT(String(Date.now())), []);
  const [v, setV] = useState<Record<string, string>>({ niche: slug ?? "" });
  useEffect(() => { if (res?.ok) done.current?.focus(); }, [res]);
  if (res?.ok) return <div ref={done} tabIndex={-1} className="rounded-xl bg-white p-6 text-ink" role="status"><h3 className="text-2xl">You’re on the list.</h3><p className="mt-2">{res.message}</p></div>;
  const f = (name: string, label: string, type = "text", required = true, auto = "off") => (
    <div><label className="label" htmlFor={"c-" + name}>{label}{!required && <span className="font-normal text-soft"> (optional)</span>}</label>
      <input id={"c-" + name} name={name} type={type} required={required} autoComplete={auto} maxLength={160} className="field" value={v[name] ?? ""} onChange={(e) => setV({ ...v, [name]: e.target.value })} /></div>);
  return (
    <form action={act} className="rounded-xl bg-white p-5 text-ink sm:p-6">
      <input type="hidden" name="t" value={t} />
      <div className="absolute -left-[9999px]" aria-hidden="true"><label>Leave this empty<input name="company_url" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {f("contact", "Your name", "text", true, "name")}{f("business", "Business name", "text", true, "organization")}
        {f("email", "Email", "email", true, "email")}{f("phone", "Phone", "tel", false, "tel")}
        {f("city", "City and state", "text", true, "address-level2")}{f("website", "Website", "text", false, "url")}
        {slug ? <input type="hidden" name="niche" value={slug} /> : (
          <div className="sm:col-span-2"><label className="label" htmlFor="c-niche">What do you do?</label>
            <select id="c-niche" name="niche" className="field" value={v.niche} onChange={(e) => setV({ ...v, niche: e.target.value })}>
              <option value="">Something else</option>{niches.map((n) => <option key={n.slug} value={n.slug}>{n.name}</option>)}</select></div>)}
      </div>
      {res && !res.ok && <p className="oops mt-4" role="alert">{res.message}</p>}
      <button className="btn btn-go mt-5 w-full text-lg" disabled={busy}>{busy ? "Sending…" : "Get my free map check"}</button>
      <p className="hint mt-3">We only use this to prepare your check and reply to you. <a className="link" href="/privacy">Privacy</a></p>
    </form>
  );
}
