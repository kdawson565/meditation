"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { useCheckins, useLoops, useNights, usePromise, useSupportDay, useValues } from "@/lib/hooks";
import { PromiseMark } from "@/components/PromiseBits";
import { daysInMonth, formatLong, todayStr } from "@/lib/dates";
import { dayValueOf, isEvening } from "@/lib/values";
import { addLoop, markSupportDay, nightId, saveNight, setDayValues, updateLoop } from "@/lib/store";
import { suggestsDistress } from "@/lib/safety";
import type { Night } from "@/lib/types";
import HorizonLine from "@/components/HorizonLine";
import TideLine from "@/components/TideLine";

/**
 * The Night ritual: shutdown list, three wins, one connection, and a values reflection.
 * Opens at 6pm (until the 4am rollover). Everything saves as you go; nothing is required.
 */
export default function NightPage() {
  const today = todayStr();
  const night = useLiveQuery(async () => (await db.nights.get(nightId(today))) ?? null, [today]);
  const loops = useLoops(today);
  const checkins = useCheckins();
  const nights = useNights();
  const allValues = useValues();
  const [form, setForm] = useState<Pick<Night, "wins" | "connection" | "drift"> | null>(null);
  const [lived, setLived] = useState("");
  const [loopText, setLoopText] = useState("");
  const [closing, setClosing] = useState(false);
  const loopInput = useRef<HTMLInputElement>(null);

  const todayCheckin = checkins?.find((c) => c.localDate === today);
  // seed the form once, from what's saved
  useEffect(() => {
    if (form || night === undefined || !checkins) return;
    setForm({ wins: night?.wins?.length ? [...night.wins, "", "", ""].slice(0, 3) : ["", "", ""], connection: night?.connection ?? "", drift: night?.drift ?? "" });
    setLived(todayCheckin?.evidence ?? "");
  }, [form, night, checkins, todayCheckin]);
  const promise = usePromise(today);
  const supportDay = useSupportDay(today);
  // once the support note has shown, it's remembered for the day: no more critic-facing prompts until tomorrow
  const heavyNow = !!form && suggestsDistress([...form.wins, form.connection, form.drift, lived, ...(loops ?? []).map((l) => `${l.text} ${l.firstMove ?? ""}`)]);
  useEffect(() => { if (heavyNow) void markSupportDay(today); }, [heavyNow, today]);

  const practiced = useMemo(() => {
    if (!checkins || !nights) return 0;
    const m = today.slice(0, 7);
    return new Set([...checkins.map((c) => c.localDate), ...nights.map((n) => n.localDate)].filter((d) => d.startsWith(m))).size;
  }, [checkins, nights, today]);

  if (night === undefined || !loops || !checkins || !allValues || !form) return <div aria-busy="true" />;

  // Before 6pm the evening isn't open yet (unless you've already started tonight).
  if (!isEvening() && !night) {
    return (
      <div className="fade-in space-y-6">
        <h1 className="font-serif text-3xl">Evening</h1>
        <HorizonLine tick={0.75} />
        <p className="font-serif text-lg">The evening opens at 6pm. The day isn't done yet.</p>
        <Link href="/today" className="btn btn-ghost">Back to today</Link>
      </div>
    );
  }

  const value = dayValueOf(todayCheckin, allValues);
  const save = (patch: Partial<Pick<Night, "wins" | "connection" | "drift">>) => {
    // don't create tonight's record just because an empty field lost focus
    const empty = Object.values(patch).every((v) => (Array.isArray(v) ? v.every((x) => !x) : !v));
    if (!night && empty) return;
    void saveNight(today, patch);
  };
  const add = async () => {
    const t = loopText.trim();
    if (!t) return;
    await addLoop(today, t);
    setLoopText("");
    loopInput.current?.focus();
  };
  const heavy = suggestsDistress([...form.wins, form.connection, form.drift, lived, ...loops.map((l) => `${l.text} ${l.firstMove ?? ""}`)]);

  if (night?.closedAt && !closing) {
    return (
      <div className="fade-in space-y-8">
        <div>
          <p className="eyebrow">Evening</p>
          <h1 className="mt-2 font-serif text-3xl">The day is closed.</h1>
          <p className="mt-2 text-muted">{loops.length ? `${loops.length} ${loops.length === 1 ? "loop is" : "loops are"} written down and will be there in the morning.` : "Nothing left open."} Rest well.</p>
        </div>
        <TideLine level={practiced / daysInMonth(today)} label={`${practiced} ${practiced === 1 ? "day" : "days"} practiced this month`} />
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-ghost" onClick={() => void saveNight(today, { closedAt: undefined })}>Open it again</button>
          <Link href="/today" className="btn-quiet inline-flex items-center rounded-full">Back to today</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in space-y-9">
      <header>
        <p className="text-sm text-muted">{formatLong(today)}</p>
        <h1 className="mt-1 font-serif text-3xl">Close the day</h1>
        <HorizonLine className="mt-4" tick={0.88} />
        <p className="mt-4 text-[15px] text-muted">Everything here is optional, and it saves as you go.</p>
      </header>

      <section aria-labelledby="sd-h" className="space-y-3">
        <div>
          <h2 id="sd-h" className="font-serif text-xl">Shutdown list</h2>
          <p className="text-[15px] text-muted">What's still open? Put it down here so it can wait until morning.</p>
        </div>
        {loops.length > 0 && (
          <ul className="space-y-3">
            {loops.map((l) => (
              <li key={l.id} className="card-quiet !p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-serif text-lg">{l.text}</p>
                  <button type="button" className="btn-quiet -mr-2 -mt-2 shrink-0 rounded-full text-sm" aria-label={`Remove "${l.text}"`} onClick={() => void updateLoop(l.id, { deletedAt: new Date().toISOString() })}>Remove</button>
                </div>
                <label htmlFor={`fm-${l.id}`} className="sr-only">First move tomorrow for {l.text}</label>
                <input id={`fm-${l.id}`} className="field mt-2 !py-2 text-[15px]" defaultValue={l.firstMove ?? ""} maxLength={160} placeholder="First move tomorrow (optional)"
                  onBlur={(e) => { const v = e.target.value.trim(); if (v !== (l.firstMove ?? "")) void updateLoop(l.id, { firstMove: v || undefined }); }}
                  onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
              </li>
            ))}
          </ul>
        )}
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void add(); }}>
          <label htmlFor="loop-new" className="sr-only">Add an open loop</label>
          <input id="loop-new" ref={loopInput} className="field" value={loopText} maxLength={200} placeholder={loops.length ? "Another one…" : "An open loop…"} onChange={(e) => setLoopText(e.target.value)} />
          <button className="btn btn-ghost shrink-0" disabled={!loopText.trim()}>Add</button>
        </form>
      </section>

      <section aria-labelledby="wins-h" className="space-y-3">
        <div>
          <h2 id="wins-h" className="font-serif text-xl">Three wins</h2>
          <p className="text-[15px] text-muted">Any size counts.</p>
        </div>
        {form.wins.map((w, i) => (
          <div key={i}>
            <label htmlFor={`win-${i}`} className="sr-only">Win {i + 1}</label>
            <input id={`win-${i}`} className="field serif" value={w} maxLength={160} placeholder={["The first one…", "And another…", "And one more…"][i]}
              onChange={(e) => setForm({ ...form, wins: form.wins.map((x, j) => (j === i ? e.target.value : x)) })}
              onBlur={() => save({ wins: form.wins.map((x) => x.trim()) })} />
          </div>
        ))}
      </section>

      <section aria-labelledby="conn-h" className="space-y-3">
        <div>
          <h2 id="conn-h" className="font-serif text-xl">One connection</h2>
          <p className="text-[15px] text-muted">A moment with someone you want to remember.</p>
        </div>
        <label htmlFor="conn" className="sr-only">One connection</label>
        <input id="conn" className="field serif" value={form.connection} maxLength={280} placeholder="Today, with…"
          onChange={(e) => setForm({ ...form, connection: e.target.value })} onBlur={() => save({ connection: form.connection.trim() })} />
      </section>

      {promise && <PromiseMark entry={promise} heading="This morning's promise" />}

      {value && todayCheckin && (
        <section aria-labelledby="vr-h" className="card space-y-4">
          <div>
            <h2 id="vr-h" className="text-sm text-muted">This morning you chose</h2>
            <p className="font-serif text-2xl">{value.name}</p>
            {value.definition && <p className="font-serif text-lg text-muted">{value.definition}</p>}
          </div>
          <div>
            <label htmlFor="lived" className="mb-2 block text-[15px]">Where did I live it? <span className="text-muted">(optional)</span></label>
            <input id="lived" className="field serif" value={lived} maxLength={280} placeholder="Even a small moment…"
              onChange={(e) => setLived(e.target.value)} onBlur={() => { if (lived.trim() !== (todayCheckin.evidence ?? "")) void setDayValues(todayCheckin.id, { evidence: lived }); }} />
          </div>
          {/* on a day the support note showed, "Where did I drift?" waits for another day */}
          {(!supportDay || form.drift) && (
            <>
              <div>
                <label htmlFor="drift" className="mb-2 block text-[15px]">Where did I drift? <span className="text-muted">(optional)</span></label>
                <input id="drift" className="field serif" value={form.drift} maxLength={280} placeholder="No judgement, just noticing…"
                  onChange={(e) => setForm({ ...form, drift: e.target.value })} onBlur={() => save({ drift: form.drift.trim() })} />
              </div>
              <p className="text-sm text-muted">Drifting is normal. Coming back is the practice.</p>
            </>
          )}
        </section>
      )}

      {heavy && (
        <p role="note" className="rounded-2xl border border-brass bg-surface p-5 font-serif text-lg">Some of what you wrote sounded heavy. Ballast isn't a therapist and can't be there the way a person can. If this is more than a rough patch, please reach out to someone you trust, or a crisis line. In the US you can call or text 988.</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn" disabled={closing} onClick={async () => {
          setClosing(true);
          // catch anything still in a focused field
          await saveNight(today, { wins: form.wins.map((x) => x.trim()), connection: form.connection.trim(), drift: form.drift.trim(), closedAt: new Date().toISOString() });
          if (todayCheckin && lived.trim() !== (todayCheckin.evidence ?? "")) await setDayValues(todayCheckin.id, { evidence: lived });
          if (loopText.trim()) await add();
          setClosing(false);
        }}>Close the day</button>
        <Link href="/today" className="btn-quiet inline-flex items-center rounded-full">Back</Link>
      </div>
    </div>
  );
}
