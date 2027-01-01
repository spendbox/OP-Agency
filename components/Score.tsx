import { leadScore, scoreTag } from "@/lib/score";
import { longDate } from "@/lib/format";
import type { Lead } from "@/lib/types";
/** How ready this lead is, what is missing, and what came with the uploaded list. */
export function Score({ lead }: { lead: Lead }) {
  const { score, missing } = leadScore(lead), i = lead.info ?? {}, facts = [i.reviews && `${i.reviews} Google review${i.reviews === "1" ? "" : "s"}${i.rating ? `, rated ${i.rating}` : ""}`, i.photos && `${i.photos} photos on Google`, i.type, i.claimed === "no" && "Google profile not claimed", i.email_check && { good: "Email check passed", bad: "Email check failed", unsure: "Email couldn’t be confirmed", other: "Email belongs to another company’s domain" }[i.email_check]].filter(Boolean) as string[];
  return <section className="card"><div className="flex items-center justify-between gap-3"><h2 className="text-xl">Lead score</h2><strong className={`tag !text-base ${scoreTag(score)}`}>{score} out of 100</strong></div>
    {missing.length > 0 ? <p className="mt-2"><strong>Missing:</strong> {missing.join(", ")}.</p> : <p className="mt-2">Nothing is missing.</p>}
    {facts.length > 0 && <p className="mt-1">From the uploaded list: {facts.join(". ")}.</p>}
    <p className="hint mt-2">Points for a working email (30), a contact name and phone (15 each), a website (10), a city (5), few Google reviews (up to 15) and a rating of 4 or more (10).{lead.research?.at ? ` Gap check done ${longDate(lead.research.at)}.` : ""}</p></section>;
}
