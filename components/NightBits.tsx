"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { useLoops } from "@/lib/hooks";
import { addDays } from "@/lib/dates";
import { nightId, updateLoop } from "@/lib/store";

/** Last night's shutdown list, carried into this morning. Check things off; the rest simply stay with last night. */
export function LoopsCarry({ today }: { today: string }) {
  const loops = useLoops(addDays(today, -1));
  if (!loops?.length) return null;
  const done = loops.filter((l) => l.doneOn).length;
  return (
    <section aria-labelledby="carry-h" className="card-quiet space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="carry-h" className="text-sm text-muted">From last night</h2>
        {done > 0 && <p className="text-sm text-muted">{done} of {loops.length} done</p>}
      </div>
      <ul className="space-y-1">
        {loops.map((l) => (
          <li key={l.id}>
            <button type="button" role="checkbox" aria-checked={!!l.doneOn} onClick={() => void updateLoop(l.id, { doneOn: l.doneOn ? undefined : today })}
              className="flex min-h-[44px] w-full items-start gap-3 py-1 text-left">
              <span aria-hidden className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-calm ${l.doneOn ? "border-deep bg-deep text-on-deep" : "border-muted"}`}>
                {l.doneOn && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>}
              </span>
              <span>
                <span className={`block font-serif text-lg ${l.doneOn ? "text-muted line-through decoration-1" : ""}`}>{l.text}</span>
                {l.firstMove && <span className="block text-sm text-muted">First move: {l.firstMove}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">Just for this morning. Anything left stays with last night.</p>
    </section>
  );
}

/** After 6pm: the way into tonight's ritual, or what tonight already holds. */
export function EveningCard({ today }: { today: string }) {
  const night = useLiveQuery(async () => (await db.nights.get(nightId(today))) ?? null, [today]);
  const loops = useLoops(today);
  if (night === undefined || !loops) return null;
  const wins = night?.wins.filter((w) => w.trim()).length ?? 0;
  const parts = [loops.length && `${loops.length} open ${loops.length === 1 ? "loop" : "loops"}`, wins && `${wins} ${wins === 1 ? "win" : "wins"}`, night?.connection.trim() && "a connection"].filter(Boolean);
  return (
    <Link href="/today/night" className="card flex items-center justify-between gap-4 transition-colors duration-calm hover:border-muted">
      <span>
        <span className="eyebrow block">Evening</span>
        <span className="mt-1 block font-serif text-xl">{night?.closedAt ? "Tonight is closed." : "Close the day"}</span>
        <span className="mt-1 block text-[15px] text-muted">{parts.length ? parts.join(" · ") : "Shutdown list, three wins, one connection. About two minutes."}</span>
      </span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="shrink-0 text-muted"><path d="M9 5l7 7-7 7" /></svg>
    </Link>
  );
}
