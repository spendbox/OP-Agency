import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env } from "./env";
// One place for every request to Claude. Only signed-in staff start one, by pressing a button.
export const MODEL = "claude-opus-5-6";
export const claudeReady = () => !!env.claude();
type Use = { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null; server_tool_use?: { web_search_requests?: number } | null };
/** About what one answer cost, in dollars. */
export const costOf = (u: Use) => (u.input_tokens * 4 + (u.cache_creation_input_tokens ?? 0) * 5 + (u.cache_read_input_tokens ?? 0) * 0.2 + u.output_tokens * 20) / 1e6 + (u.server_tool_use?.web_search_requests ?? 0) * 0.01;
export type Part = { type: "text"; text: string } | { type: "file"; name: string; mime: string; data: string };
type Block = Anthropic.Beta.Messages.BetaContentBlockParam;
const block = (p: Part): Block[] => {
  if (p.type === "text") return [{ type: "text", text: p.text }];
  const label: Block = { type: "text", text: `File: ${p.name}` };
  if (p.mime === "application/pdf") return [label, { type: "document", title: p.name, source: { type: "base64", media_type: "application/pdf", data: p.data } }];
  if (p.mime === "text/csv") return [label, { type: "document", title: p.name, source: { type: "text", media_type: "text/plain", data: Buffer.from(p.data, "base64").toString("utf8").slice(0, 120_000) } }];
  return [label, { type: "image", source: { type: "base64", media_type: p.mime as "image/png" | "image/jpeg", data: p.data } }];
};
/** Asks once and gives back an answer in the exact shape of `schema`. Files come first, so the question is read last. */
export async function ask<T>(q: { system: string; parts: Part[]; schema: Record<string, unknown>; effort?: "low" | "medium" | "high" }): Promise<{ data: T; cost: number }> {
  const client = new Anthropic({ apiKey: env.claude(), timeout: 240_000, maxRetries: 1 }), stop = AbortSignal.timeout(280_000); let cost = 0, end: string | null = null;
  for (let i = 0; i < 2; i++) {
    const r = await client.beta.messages.create({ model: MODEL, max_tokens: 16_000, system: q.system, messages: [{ role: "user", content: q.parts.flatMap(block) }], output_config: { effort: q.effort ?? "medium", format: { type: "json_schema", schema: q.schema } }, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }, { signal: stop });
    cost += costOf(r.usage); end = r.stop_reason;
    if (end === "end_turn") { const t = r.content.findLast((b) => b.type === "text"); try { if (t?.type === "text") return { data: JSON.parse(t.text) as T, cost }; } catch {} }
    if (end !== "schema_enforcement_failed" && end !== "end_turn") break;
  }
  throw Object.assign(new Error(`unfinished: ${end}`), { cost });
}
/** Plain words for the person who pressed the button. */
export function why(e: unknown) {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return "Claude refused the key. Check ANTHROPIC_API_KEY in Vercel, then redeploy.";
  if (e instanceof Anthropic.RateLimitError) return "Claude is busy or your limit is reached. Wait a minute and try again.";
  if (e instanceof Anthropic.BadRequestError && /credit|billing/i.test(e.message)) return "Your Claude account is out of credit. Add credit, then try again.";
  if (e instanceof Anthropic.BadRequestError && /pdf|image|document|page/i.test(e.message)) return "Claude couldn’t open that file. Save it again as a normal PDF without a password, and upload it once more.";
  if (e instanceof Anthropic.APIUserAbortError || e instanceof Anthropic.APIConnectionError) return "Claude took too long to answer. Try again.";
  if ((e as { plain?: boolean })?.plain) return (e as Error).message;
  return "Claude couldn’t finish. Nothing was changed. Please try again.";
}
export const plain = (message: string, cost = 0) => Object.assign(new Error(message), { plain: true, cost });
