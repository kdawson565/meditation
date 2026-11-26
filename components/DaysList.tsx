"use client";
import { useMemo, useState } from "react";
import type { Checkin, Entry, Loop, Night, Value } from "@/lib/types";
import type { Quadrant } from "@/lib/quadrant";
import { formatLong } from "@/lib/dates";
import { dayValueOf, livedValue } from "@/lib/values";
import DayDot, { EveningDot } from "./DayDot";

const PAGE = 30;

/** Every day you practiced, newest first, one quiet row each. Tap to open the full day. */
export default function DaysList({ checkins, entries, nights, loops, values, quadrants, onSelect }: {
  checkins: Checkin[]; entries: Entry[]; nights: Night[]; loops: Loop[]; values: Value[]; quadrants: Map<string, Quadrant>; onSelect: (date: string) => void;
}) {
  const [shown, setShown] = useState(PAGE);
  const days = useMemo(() => {
    const byC = new Map(checkins.map((c) => [c.localDate, c]));
    const byN = new Map(nights.map((n) => [n.localDate, n]));
    const dates = [...new Set([...byC.keys(), ...byN.keys(), ...entries.map((e) => e.localDate), ...loops.map((l) => l.localDate)])].sort().reverse();
    return dates.map((date) => ({ date, c: byC.get(date), n: byN.get(date), sail: entries.find((e) => e.localDate === date && e.sail)?.sail, loops: loops.filter((l) => l.localDate === date).length }));
  }, [checkins, entries, nights, loops]);

  if (!days.length) return <p className="text-[15px] text-muted">Your days will collect here, newest first, once you check in.</p>;
  return (
    <div>
      <ul className="divide-y divide-line border-y border-line">
        {days.slice(0, shown).map(({ date, c, n, sail, loops: nLoops }) => {
          const q = quadrants.get(date);
          const value = dayValueOf(c, values);
          const wins = n?.wins.filter((w) => w.trim()).length ?? 0;
          const evening = [nLoops && `${nLoops} ${nLoops === 1 ? "loop" : "loops"}`, wins && `${wins} ${wins === 1 ? "win" : "wins"}`, n?.connection.trim() && "a connection"].filter(Boolean);
          return (
            <li key={date}>
              <button type="button" onClick={() => onSelect(date)} className="flex min-h-[56px] w-full items-start gap-3 py-3 text-left transition-colors duration-calm hover:bg-surface">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center">{c && q ? <DayDot q={q} ring={livedValue(c)} /> : n ? <EveningDot /> : null}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-[15px]">{formatLong(date)}</span>
                    {c && <span className="shrink-0 text-sm tabular-nums text-muted">{c.drive} · {c.peace}{c.voice != null ? ` · ${c.voice}` : ""}</span>}
                  </span>
                  {(value || sail) && <span className="mt-0.5 block truncate font-serif text-lg">{[value?.name, sail].filter(Boolean).join(" · ")}</span>}
                  {evening.length > 0 && <span className="mt-0.5 block text-sm text-muted">Evening: {evening.join(" · ")}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {shown < days.length && <button type="button" className="btn btn-ghost mt-4" onClick={() => setShown((s) => s + PAGE)}>Show earlier days</button>}
      <p className="mt-2 text-xs text-muted">Numbers are Drive · Peace · Voice.</p>
    </div>
  );
}
