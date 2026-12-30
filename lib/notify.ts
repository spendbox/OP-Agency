import "server-only";
import { createTransport } from "nodemailer";
import { env } from "./env";
import type { Result } from "@/app/actions/leads";
// Tells the owner about a new request. This is the only email the site sends: the owner's Gmail writes to itself.
export async function emailOwner(to: string, subject: string, text: string, replyTo?: string): Promise<Result> {
  const pass = env.gmail(), test = process.env.SMTP_TEST_PORT;
  if (!pass) return { ok: false, message: "Email alerts aren’t connected yet. Add GMAIL_APP_PASSWORD in Vercel and redeploy." };
  if (!to) return { ok: false, message: "Add your Gmail address first, then save." };
  const mail = createTransport({ ...(test ? { host: "127.0.0.1", port: Number(test), ignoreTLS: true } : { host: "smtp.gmail.com", port: 465, secure: true }), auth: { user: to, pass }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
  try {
    await mail.sendMail({ from: { name: "Onepad", address: to }, to, replyTo, subject: subject.replace(/\s+/g, " ").slice(0, 150), text });
    return { ok: true, message: `Sent to ${to}. Check your inbox, and your spam folder.` };
  } catch (e) {
    const code = (e as { code?: string }).code, status = (e as { responseCode?: number }).responseCode; console.error("Owner alert not sent", code, status);
    if (code === "EAUTH") return { ok: false, message: "Gmail didn’t accept the password. The address here must be the Gmail account the app password was made in. If it is, make a new app password, update it in Vercel and redeploy." };
    if (code === "ECONNECTION" || code === "ETIMEDOUT" || code === "EDNS" || code === "ESOCKET") return { ok: false, message: "Couldn’t reach Gmail. Try again in a minute." };
    return { ok: false, message: "Gmail didn’t send it. Try again in a minute." };
  } finally { mail.close(); }
}
