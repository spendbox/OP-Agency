import "server-only";
import { env } from "./env";
import type { Result } from "@/app/actions/leads";
// Tells the owner about a new request. This is the only email the site sends, and it only ever goes to the owner's own address.
export async function emailOwner(to: string, subject: string, text: string, replyTo?: string): Promise<Result> {
  const key = env.resend();
  if (!key) return { ok: false, message: "Email alerts aren’t connected yet. Add RESEND_API_KEY in Vercel and redeploy." };
  if (!to) return { ok: false, message: "Add an email address first, then save." };
  try {
    const r = await fetch(`${process.env.RESEND_BASE_URL || "https://api.resend.com"}/emails`, { method: "POST", signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "Onepad <onboarding@resend.dev>", to: [to], subject: subject.replace(/\s+/g, " ").slice(0, 150), text, ...(replyTo && { reply_to: replyTo }) }) });
    if (r.ok) return { ok: true, message: `Sent to ${to}. Check your inbox, and your spam folder.` };
    const why = await r.text(); console.error("Owner alert not sent", r.status, why.slice(0, 300));
    if (r.status === 401 || /api key/i.test(why)) return { ok: false, message: "Resend didn’t accept the key. Copy it again into Vercel and redeploy." };
    if (r.status === 403) return { ok: false, message: "Resend only sends to the address you signed up there with. Use that same address here." };
    if (r.status === 429) return { ok: false, message: "Resend’s sending limit has been reached. Try again later." };
    return { ok: false, message: "Resend couldn’t send it. Check the address and try again." };
  } catch (e) { console.error("Owner alert not sent", e); return { ok: false, message: "Couldn’t reach Resend. Try again in a minute." }; }
}
