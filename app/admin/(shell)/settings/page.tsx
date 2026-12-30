import { OwnerSettings, Password, Team } from "@/components/SettingsForms";
import { loadSettings, staff } from "@/lib/auth";
import { env } from "@/lib/env";
import { must } from "@/lib/data";
import { logout } from "@/app/actions/account";
export default async function Page() {
  const { db, me, owner } = await staff(), s = await loadSettings(), list = owner ? must(await db.from("profiles").select("id,name,email,role,active").order("created_at")) : [];
  return <><h1 className="text-3xl">Settings</h1>{owner ? <><OwnerSettings s={s} alerts={!!env.resend()} /><Team list={list} me={me.id} /></> : <p className="card mt-4">Only the owner can change the agency details, price, templates and team.</p>}<Password /><form action={logout} className="mt-5"><button className="btn btn-quiet">Log out</button></form></>;
}
