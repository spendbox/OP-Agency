import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Drawer } from "@/components/Drawer";
import { LinkWatch } from "@/components/Loading";
import { Nav } from "@/components/Nav";
import { staff } from "@/lib/auth";
import { logout } from "@/app/actions/account";
export const metadata = { title: "Dashboard", robots: { index: false } };
export default async function Shell({ children }: { children: React.ReactNode }) {
  const { me } = await staff();
  return <div className="admin min-h-screen bg-paper lg:grid lg:grid-cols-[215px_1fr]">
    <Suspense><LinkWatch /></Suspense>
    <aside className="sticky top-0 hidden h-screen flex-col bg-sign p-3 lg:flex"><Link href="/admin" className="px-3 py-3"><Logo light /></Link><nav className="mt-3 flex flex-1 flex-col gap-1" aria-label="Main"><Nav side /></nav>
      <form action={logout} className="px-3 text-sm text-white/90"><p className="truncate">{me.name || me.email}</p><button className="min-h-10 font-semibold underline">Log out</button></form></aside>
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white px-4 lg:hidden"><Link href="/admin" className="flex min-h-11 items-center"><Logo /></Link>
      <Drawer><nav aria-label="Main" className="flex flex-col gap-0.5 p-3"><Nav /></nav><form action={logout} className="mt-auto border-t border-line p-4"><p className="truncate text-sm text-soft">{me.name || me.email}</p><button className="btn btn-quiet mt-2 w-full">Log out</button></form></Drawer></header>
    <main className="mx-auto w-full max-w-[1100px] min-w-0 p-4 pb-16 lg:p-8">{children}</main>
  </div>;
}
