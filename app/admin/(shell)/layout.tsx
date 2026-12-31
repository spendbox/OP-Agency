import Link from "next/link";
import { Logo } from "@/components/Site";
import { Nav } from "@/components/Nav";
import { staff } from "@/lib/auth";
import { logout } from "@/app/actions/account";
export const metadata = { title: "Dashboard", robots: { index: false } };
export default async function Shell({ children }: { children: React.ReactNode }) {
  const { me } = await staff();
  return <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[215px_1fr]">
    <aside className="sticky top-0 hidden h-screen flex-col bg-sign p-3 lg:flex"><Link href="/admin" className="px-3 py-3"><Logo light /></Link><nav className="mt-3 flex flex-1 flex-col gap-1" aria-label="Main"><Nav side /></nav>
      <form action={logout} className="px-3 text-sm text-white/90"><p className="truncate">{me.name || me.email}</p><button className="min-h-10 font-semibold underline">Log out</button></form></aside>
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white px-4 lg:hidden"><Link href="/admin"><Logo /></Link><nav className="flex gap-1 text-sm font-semibold" aria-label="More"><Link href="/admin/niches" className="flex min-h-11 items-center px-2">Niches</Link><Link href="/admin/sales" className="flex min-h-11 items-center px-2">Sales</Link><Link href="/admin/settings" className="flex min-h-11 items-center px-2">Settings</Link></nav></header>
    <main className="mx-auto w-full max-w-[1100px] min-w-0 p-4 pb-28 lg:p-8">{children}</main>
    <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Main"><Nav /></nav>
  </div>;
}
