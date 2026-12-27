"use client";
import { useState } from "react";
import { Legend, RankGrid } from "./RankGrid";
const YARD = [0,18,14,12,15,0,0, 17,11,8,7,9,14,0, 13,7,3,2,4,10,16, 11,5,2,1,2,8,13, 12,6,3,2,3,9,15, 16,10,7,5,8,12,0, 0,15,12,11,13,17,0];
const WIDE = [6,4,3,3,2,3,5, 4,3,2,2,1,2,3, 3,2,1,3,1,2,3, 2,1,3,4,3,1,2, 3,2,1,3,2,2,3, 4,3,2,1,2,3,4, 7,5,3,2,3,4,8];
const BIZ = [{ name: "Business A", ranks: YARD }, { name: "Business B", ranks: WIDE }];
export function ExampleMap({ service }: { service?: string }) {
  const [who, setWho] = useState(0), [at, setAt] = useState<number | null>(null);
  const b = BIZ[who], top = b.ranks.filter((r) => r > 0 && r < 4).length, v = at === null ? null : b.ranks[at];
  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_50px_-24px_rgba(0,66,41,.45)]">
      <div className="flex items-center justify-between gap-3 px-4 pt-4">
        <div className="flex rounded-lg bg-paper p-1" role="group" aria-label="Choose a business">
          {BIZ.map((x, i) => <button key={x.name} aria-pressed={who === i} onClick={() => setWho(i)} className={`min-h-10 rounded-md px-3 text-sm font-bold ${who === i ? "bg-sign text-white" : "text-soft"}`}>{x.name}</button>)}
        </div>
        <span className="tag tag-warn">Example</span>
      </div>
      <p className="px-4 pt-3 pb-3 text-[.95rem]" aria-live="polite">
        {v === null ? <><strong>Top three at {top} of 49 points.</strong> Tap any dot to stand there and search{service ? ` for ${service}` : ""}.</>
          : v === 0 ? <><strong>Not in the top 20 here.</strong> A person searching from this spot would never see {b.name}.</>
          : v < 4 ? <><strong>Number {v} from this spot.</strong> {b.name} is one of the first three names they see.</>
          : <><strong>Number {v} from this spot.</strong> Three other businesses come up before {b.name}.</>}
      </p>
      <RankGrid county ranks={b.ranks} size={7} picked={at} onPick={setAt} label={`Example ranking map for ${b.name}. In the top three at ${top} of 49 points.`} />
      <figcaption className="px-4 py-3"><Legend /><span className="hint mt-1 block">Made-up businesses and numbers, to show how the map works.</span></figcaption>
    </figure>
  );
}
