import "server-only";
import { createTransport } from "nodemailer";
import { env } from "./env";
import type { Settings } from "./types";
// Sends one checked email to one business, from the Google mailbox saved as the contact email in Settings.
// Only sendEmail() in app/actions/leads.ts calls this, after every rule has passed.
export const outreachReady = (s: Settings) => !!env.outreach() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email);
export async function sendOutreach(s: Settings, to: string, subject: string, text: string, pdf?: { name: string; data: Buffer }): Promise<{ ok: true } | { ok: false; message: string; maybe?: boolean }> {
  if (!outreachReady(s)) return { ok: false, message: "Sending isn’t connected yet. Use “Open in Gmail” instead." };
  const test = process.env.SMTP_TEST_PORT, mail = createTransport({ ...(test ? { host: "127.0.0.1", port: Number(test), ignoreTLS: true } : { host: "smtp.gmail.com", port: 465, secure: true }), auth: { user: s.email, pass: env.outreach() }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 25000 });
  try {
    await mail.sendMail({ from: { name: s.your_name ? `${s.your_name}, ${s.agency_name}` : s.agency_name, address: s.email }, to: { name: "", address: to }, subject: subject.replace(/\s+/g, " ").slice(0, 200), text, ...(pdf && { attachments: [{ filename: pdf.name, content: pdf.data, contentType: "application/pdf" }] }) });
    return { ok: true };
  } catch (e) {
    const code = (e as { code?: string }).code, command = (e as { command?: string }).command; console.error("Outreach email not sent", code, command, (e as { responseCode?: number }).responseCode);
    if (code === "EAUTH") return { ok: false, message: "Google didn’t accept the password. The contact email in Settings must be the mailbox the app password was made in." };
    if (code === "EENVELOPE") return { ok: false, message: "Google refused this address. Check the business’s email." };
    if (command === "DATA" || (code === "ETIMEDOUT" && command !== "CONN") || code === "ESOCKET") return { ok: false, maybe: true, message: "The connection dropped while sending, so it may have gone. Look in the mailbox’s Sent folder. If it isn’t there, press “It wasn’t sent”." };
    return { ok: false, message: "Google didn’t send it. Try again in a minute." };
  } finally { mail.close(); }
}
