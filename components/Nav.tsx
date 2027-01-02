"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { logout } from "@/app/actions/account";
const I: Record<string, string> = { Today: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 15l2.5 2.5L16 12.5", Leads: "M4 6h16M4 12h16M4 18h10", Messages: "M4 5h16v12H9l-5 4z", Niches: "M12 21s7-6.2 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", Playbook: "M12 6c-2-1.5-5-2-8-1.500v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13c-3-.5-6 0-8 1.500zM12 6v13", Clients: "M4 13l5 5L20 6", Sales: "M5 20V11M12 20V4M19 20v-6", More: "M5 12h.01M12 12h.01M19 12h.01", Settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5" };
const MAIN = ["Today", "Leads", "Clients", "Playbook"];
const NAV: [string, string][] = [["/admin", "Today"], ["/admin/leads", "Leads"], ["/admin/messages", "Messages"], ["/admin/playbook", "Playbook"], ["/admin/niches", "Niches"], ["/admin/clients", "Clients"], ["/admin/sales", "Sales"], ["/admin/settings", "Settings"]];
const Icon = ({ t, on }: { t: string; on?: boolean }) => <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth={t === "More" ? 4 : on ? 2.6 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[t]} /></svg>;
/** Everything that doesn't fit in the phone's bottom bar. */
function More({ path }: { path: string }) {
  const box = useRef<HTMLDialogElement>(null), rest = NAV.filter(([, t]) => !MAIN.includes(t)), here = rest.some(([h]) => path.startsWith(h));
  useEffect(() => box.current?.close(), [path]);
  return <><button type="button" aria-haspopup="dialog" onClick={() => box.current?.showModal()} className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${here ? "text-sign" : "text-soft"}`}><Icon t="More" />More</button>
    <dialog ref={box} aria-label="More" className="sheet" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}><div className="p-3"><ul>{rest.map(([h, t]) => <li key={h}><Link href={h} onClick={() => box.current?.close()} aria-current={path.startsWith(h) ? "page" : undefined} className={`flex min-h-14 items-center gap-4 rounded-lg px-3 text-lg font-semibold ${path.startsWith(h) ? "bg-sign-pale text-sign" : ""}`}><Icon t={t} />{t}</Link></li>)}</ul>
      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3"><form action={logout}><button className="btn btn-quiet w-full">Log out</button></form><button type="button" className="btn btn-quiet" onClick={() => box.current?.close()}>Close</button></div></div></dialog></>;
}
export function Nav({ side }: { side?: boolean }) {
  const path = usePathname(), on = (h: string) => (h === "/admin" ? path === h : path.startsWith(h));
  const items = side ? NAV : MAIN.map((t) => NAV.find((x) => x[1] === t)!);
  return <>{items.map(([h, t]) => <Link key={h} href={h} aria-current={on(h) ? "page" : undefined} className={side ? `flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold ${on(h) ? "bg-white text-sign" : "text-white/90 hover:bg-white/10"}` : `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${on(h) ? "text-sign" : "text-soft"}`}>
    <Icon t={t} on={on(h)} />{t}</Link>)}{!side && <More path={path} />}</>;
}
