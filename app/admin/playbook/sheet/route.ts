import { loadSettings, staff } from "@/lib/auth";
import { all, getNiches } from "@/lib/data";
import { money, today } from "@/lib/format";
import { INDUSTRY_STATUS, INDUSTRY_TESTS, STAGE_INFO, STAGE_KEYS, toHuman } from "@/lib/script";
import type { Play } from "@/lib/types";
import { xlsx } from "@/lib/xlsx";
/** The whole playbook as a spreadsheet, made fresh each time so it never falls behind. */
export async function GET() {
  const { db } = await staff(), [s, niches, plays] = await Promise.all([loadSettings(), getNiches(), all<Play>((a, b) => db.from("playbook").select("*").eq("archived", false).order("position").order("id").range(a, b))]);
  const text = (t: string) => toHuman(t.replace(/\{\{price\}\}/g, money(s.price))), who = (x: Play) => niches.find((n) => n.id === x.niche_id)?.name ?? "Every industry", step = (x: Play) => STAGE_INFO[x.stage][0], of = (...k: string[]) => STAGE_KEYS.flatMap((g) => plays.filter((x) => x.stage === g && k.includes(x.kind)));
  const order = INDUSTRY_STATUS.map(([k]) => k), rank = (x?: string) => (x ? order.indexOf(x) : order.length), status = (x?: string) => INDUSTRY_STATUS.find(([k]) => k === x)?.[1] ?? "Not decided";
  const file = xlsx([
    { name: "Industries", widths: [28, 15, 34, 24, 26, 26, 60, 44, 24], rows: [["Industry", "Decision", "Typical job price", "Jobs that cover the fee", "Google reviews", "Specialist agencies", "Why", "Proof", "Checks still to do"], ...[...niches].sort((a, b) => rank(a.sales.status) - rank(b.sales.status)).map((n) => [n.name, status(n.sales.status), n.sales.job ?? "", n.sales.covers ?? "", n.sales.reviews ?? "", n.sales.agencies ?? "", n.sales.note ?? "", n.sales.source ?? "", n.sales.status === "rejected" ? "" : INDUSTRY_TESTS.filter(([k]) => n.sales[k as "value"] !== "yes").map(([, t]) => t).join("\n")])] },
    { name: "Test a new industry", widths: [34, 80, 12, 50], pick: { col: 2, list: ["Yes", "No"] }, rows: [["Check", "How", "Passed", "What you found"], ...INDUSTRY_TESTS.map(([, t, h]) => [t, h, "", ""])] },
    { name: "Checklist", widths: [18, 40, 78, 26, 10, 36], pick: { col: 4, list: ["Yes"] }, rows: [["Step", "What to do", "How", "Industry", "Done", "Notes"], ...of("check").map((x) => [step(x), x.title, text(x.body), who(x), "", ""])] },
    { name: "Call scripts", widths: [18, 10, 28, 80, 50, 26, 40], rows: [["Step", "Type", "Name", "Words", "Private note", "Industry", "Their answer"], ...of("say", "ask").map((x) => [step(x), x.kind === "ask" ? "Ask" : "Say", x.title, text(x.body), text(x.tip), who(x), ""])] },
    { name: "Questions and answers", widths: [40, 85, 50, 26, 18], rows: [["What they say or ask", "What you answer", "What to do next", "Industry", "Step"], ...of("answer").map((x) => [x.title, x.body ? text(x.body) : "NEEDS AN ANSWER", text(x.tip), who(x), step(x)])] },
  ]);
  return new Response(new Uint8Array(file), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="onepad-playbook-${today()}.xlsx"`, "Cache-Control": "private, no-store" } });
}
