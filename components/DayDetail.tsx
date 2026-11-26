"use client";
import Link from "next/link";
import type { Checkin, Entry, Loop, Night, Value } from "@/lib/types";
import { dayValueOf } from "@/lib/values";
import type { Quadrant } from "@/lib/quadrant";
import { QUADRANT_INFO } from "@/lib/quadrant";
import { PRACTICES } from "@/lib/practices";
import DayDot from "./DayDot";

const RESULT = { filled: "Filled", partly: "Partly filled", not: "Not this time" } as const;

/** One day, in full: dials, the value carried and the moment it was lived, the Sail, and what was written. */
export default function DayDetail({ date, checkin, q, entries, values, night, loops = [] }: { date: string; checkin?: Checkin; q?: Quadrant; entries: Entry[]; values: Value[]; night?: Night; loops?: Loop[] }) {
  if (!checkin && !entries.length && !night && !loops.length) return <p className="text-[15px] text-muted">No check-in this day. That's fine; the next one is simply another place to begin.</p>;
  const carried = dayValueOf(checkin, values);
  const sails = entries.filter((e) => e.sail);
  return (
    <div className="space-y-5">
      {checkin && (
        <div className="card space-y-4">
          {q && <p className="flex items-center gap-2 text-[15px]"><DayDot q={q} ring={!!checkin.evidence?.trim()} size={24} />{QUADRANT_INFO[q].name}: <span className="text-muted">{QUADRANT_INFO[q].line.toLowerCase()}</span></p>}
          <dl className="grid grid-cols-3 gap-3">
            {([["Drive", checkin.drive, checkin.driveAfter], ["Peace", checkin.peace, checkin.peaceAfter], ["Voice", checkin.voice, undefined]] as const).filter(([, v]) => v != null).map(([k, v, after]) => (
              <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-serif text-2xl tabular-nums">{v}{after && after !== v ? <span className="text-lg text-muted"> → {after}</span> : null}</dd></div>
            ))}
          </dl>
          {carried && (
            <div className="border-t border-line pt-4">
              <p className="text-sm text-muted">Carried</p>
              <p className="font-serif text-xl">{carried.name}</p>
              {checkin.evidence?.trim() ? <p className="mt-1 font-serif text-lg">“{checkin.evidence.trim()}”</p> : <p className="mt-1 text-sm text-muted">No moment noted. Carrying it counts.</p>}
            </div>
          )}
        </div>
      )}
      {sails.map((e) => {
        const serves = values.find((v) => v.id === e.sailValue);
        return (
          <div key={`s${e.id}`} className="card-quiet">
            <p className="text-sm text-muted">One thing that mattered{e.sailResult ? ` · ${RESULT[e.sailResult]}` : ""}</p>
            <p className="mt-1 font-serif text-lg">{e.sail}</p>
            {serves && <p className="mt-1 text-sm text-muted">Serves {serves.name}</p>}
          </div>
        );
      })}
      {entries.map((e) => (
        <div key={e.id}>
          <p className="text-sm text-muted">{PRACTICES[e.practice].title}</p>
          <p className="mt-1 whitespace-pre-line font-serif text-lg">{e.body}</p>
        </div>
      ))}
      {(night || loops.length > 0) && <EveningDetail night={night} loops={loops} />}
      <Link href={`/archive?date=${date}`} className="inline-block text-[15px] text-brass-ink underline underline-offset-4">Open in the archive</Link>
    </div>
  );
}

/** The evening, as written: shutdown list, wins, connection, drift. Blank parts aren't shown. */
function EveningDetail({ night, loops }: { night?: Night; loops: Loop[] }) {
  const wins = night?.wins.filter((w) => w.trim()) ?? [];
  return (
    <div className="card-quiet space-y-4">
      <p className="eyebrow">Evening</p>
      {loops.length > 0 && (
        <div>
          <p className="text-sm text-muted">Shutdown list</p>
          <ul className="mt-1 space-y-1">
            {loops.map((l) => (
              <li key={l.id} className="text-[15px]">
                <span className={l.doneOn ? "text-muted line-through decoration-1" : undefined}>{l.text}</span>
                {l.firstMove && <span className="text-muted"> · first move: {l.firstMove}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {wins.length > 0 && (
        <div>
          <p className="text-sm text-muted">Wins</p>
          <ul className="mt-1 space-y-1">{wins.map((w, i) => <li key={i} className="font-serif text-lg">{w}</li>)}</ul>
        </div>
      )}
      {night?.connection.trim() && (
        <div>
          <p className="text-sm text-muted">Connection</p>
          <p className="font-serif text-lg">{night.connection}</p>
        </div>
      )}
      {night?.drift.trim() && (
        <div>
          <p className="text-sm text-muted">Where I drifted</p>
          <p className="font-serif text-lg">{night.drift}</p>
        </div>
      )}
    </div>
  );
}
