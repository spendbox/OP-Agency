"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const I: Record<string, string> = { Today: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 15l2.5 2.5L16 12.5", Leads: "M4 6h16M4 12h16M4 18h10", Messages: "M4 5h16v12H9l-5 4z", Niches: "M12 21s7-6.2 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", Playbook: "M12 6c-2-1.5-5-2-8-1.500v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13c-3-.5-6 0-8 1.500zM12 6v13", Clients: "M4 13l5 5L20 6", Sales: "M5 20V11M12 20V4M19 20v-6", Settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5" };
const NAV: [string, string][] = [["/admin", "Today"], ["/admin/leads", "Leads"], ["/admin/messages", "Messages"], ["/admin/playbook", "Playbook"], ["/admin/niches", "Niches"], ["/admin/clients", "Clients"], ["/admin/sales", "Sales"], ["/admin/settings", "Settings"]];
const Icon = ({ t, on }: { t: string; on?: boolean }) => <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth={t === "More" ? 4 : on ? 2.6 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[t]} /></svg>;
/** The same list in the green side panel on a computer, and in the menu on a phone. */
export function Nav({ side }: { side?: boolean }) {
  const path = usePathname();
  return <>{NAV.map(([h, t]) => { const on = h === "/admin" ? path === h : path.startsWith(h); return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 font-semibold ${side ? `min-h-11 ${on ? "bg-white text-sign" : "text-white/90 hover:bg-white/10"}` : `min-h-13 text-[1.05rem] ${on ? "bg-sign-pale text-sign" : ""}`}`}>
    <svg viewBox="0 0 24 24" className="size-[22px] shrink-0" fill="none" stroke="currentColor" strokeWidth={on ? 2.6 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[t]} /></svg>{t}</Link>; })}</>;
}
