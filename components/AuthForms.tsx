"use client";
import { useActionState, useState } from "react";
import { acceptLink, login } from "@/app/actions/account";
import { Logo } from "./Logo";
const Box = ({ title, children }: { title: string; children: React.ReactNode }) => <main className="flex min-h-screen items-center justify-center bg-land p-4"><div className="card w-full max-w-sm p-6"><Logo /><h1 className="mt-5 text-2xl">{title}</h1>{children}</div></main>;
export function LoginForm({ off }: { off: boolean }) {
  const [res, act, busy] = useActionState(login, null), [email, setEmail] = useState("");
  return <Box title="Team login"><form action={act} className="mt-4 space-y-4">
    <label className="block"><span className="label">Email</span><input className="field" type="email" name="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    <label className="block"><span className="label">Password</span><input className="field" type="password" name="password" autoComplete="current-password" required /></label>
    {(res && !res.ok || off) && <p className="oops" role="alert">{res && !res.ok ? res.message : "This account doesn’t have access. Ask the owner to invite you."}</p>}
    <button className="btn w-full" disabled={busy} data-load={busy ? "" : undefined}>{busy ? "Logging in…" : "Log in"}</button><p className="hint">Forgot your password? Ask the owner for a new password link.</p></form></Box>;
}
export function WelcomeForm({ token, type }: { token: string; type: string }) {
  const [res, act, busy] = useActionState(acceptLink, null);
  return <Box title="Choose your password"><form action={act} className="mt-4 space-y-4"><input type="hidden" name="token" value={token} /><input type="hidden" name="type" value={type} /><input type="hidden" name="again" value={res ? "1" : ""} />
    <label className="block"><span className="label">New password</span><input className="field" type="password" name="password" minLength={10} autoComplete="new-password" required /><span className="hint">At least 10 characters.</span></label>
    {res && !res.ok && <p className="oops" role="alert">{res.message}</p>}<button className="btn w-full" disabled={busy} data-load={busy ? "" : undefined}>{busy ? "Saving…" : "Save and log in"}</button></form></Box>;
}
