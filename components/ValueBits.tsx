"use client";
import Link from "next/link";
import { useState } from "react";
import type { Checkin, Value } from "@/lib/types";
import { saveProfile, setDayValues } from "@/lib/store";
import { suggestsDistress } from "@/lib/safety";
import { DAY_VALUE_STARTERS } from "@/lib/values";

/** A row of value chips. Tapping the chosen one again clears it. */
export function ValueChips({ values, value, onChange, label, extra }: {
  values: Value[];
  value?: string;
  onChange: (id: string | undefined) => void;
  label: string;
  extra?: { id: string; name: string }[];
}) {
  const items = [...values.map((v) => ({ id: v.id, name: v.name })), ...(extra ?? [])];
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {items.map((v) => (
        <button key={v.id} type="button" role="radio" aria-checked={value === v.id} onClick={() => onChange(value === v.id ? undefined : v.id)}
          className="chip">
          {v.name}
        </button>
      ))}
    </div>
  );
}

/**
 * "One moment today you lived Presence." Optional, one line. A blank day shows nothing and is never marked missed.
 * Used on the logged screen (today), at close in the evening, and the next morning for yesterday.
 */
export function EvidenceCard({ checkin, values, when }: { checkin: Checkin; values: Value[]; when: "today" | "yesterday" }) {
  const [text, setText] = useState(checkin.evidence ?? "");
  const [picked, setPicked] = useState<string | undefined>(checkin.floorValueId);
  const [kept, setKept] = useState(false);
  const carried = values.find((v) => v.id === picked);
  const day = when === "today" ? "today" : "yesterday";
  const save = () => {
    if (text.trim() === (checkin.evidence ?? "")) return;
    void setDayValues(checkin.id, { evidence: text });
    setKept(true);
  };
  const heavy = kept && suggestsDistress([text]);
  return (
    <section aria-labelledby={`ev-${checkin.id}`} className="space-y-3 rounded-2xl border border-line p-5">
      <p id={`ev-${checkin.id}`} className="text-sm text-muted">
        {carried ? <>{when === "today" ? "Today you carried" : "Yesterday you carried"} <span className="text-ink">{carried.name}</span></> : `A value, ${day}`}
      </p>
      {!checkin.floorValueId && (
        <ValueChips values={values} value={picked} label="Which value" onChange={(id) => { setPicked(id); if (id) void setDayValues(checkin.id, { floorValueId: id }); }} />
      )}
      <label htmlFor={`ev-in-${checkin.id}`} className="block font-serif text-lg leading-relaxed">
        One moment {day} you lived {carried ? carried.name : "one of your values"}.
      </label>
      {carried?.definition && <p className="-mt-2 text-sm text-muted">{carried.definition}</p>}
      <input id={`ev-in-${checkin.id}`} className="field serif" value={text} maxLength={280} placeholder="Even a small one counts…"
        onChange={(e) => { setText(e.target.value); setKept(false); }} onBlur={save}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
      <p className="text-sm text-muted" aria-live="polite">{kept ? "Kept." : "Optional. Skipping is fine."}</p>
      {heavy && (
        <p role="note" className="rounded-xl border border-brass p-3 text-[15px]">That sounded heavy. Ballast isn't a therapist and can't be there the way a person can. If this is more than a rough patch, please reach out to someone you trust, or a crisis line. In the US you can call or text 988.</p>
      )}
    </section>
  );
}

/** The calm, skippable invitation for people who haven't set values. Never blocks the ritual. */
export function ValuesInvite() {
  return (
    <aside aria-labelledby="vi-h" className="rounded-2xl border border-line bg-surface p-5">
      <h2 id="vi-h" className="font-serif text-xl">Goals move. Values hold.</h2>
      <p className="mt-2 text-[15px] text-muted">Your values are the ballast. Your goals are the sails. Choosing yours takes about three minutes, and the ritual works the same either way.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href="/values" className="btn">Choose my values</Link>
        <button className="btn-quiet rounded-full" onClick={() => void saveProfile({ valuesInviteDismissed: true })}>Not now</button>
      </div>
    </aside>
  );
}

/**
 * Today's value. Chips are your core values (or five starter words if you haven't chosen any), plus "Other…"
 * for a word that's just for today. A core value is stored by id; anything else as the day's word.
 */
export function DayValuePicker({ values, floorValueId, dayValue, onPick, carried }: {
  values: Value[];
  floorValueId?: string;
  dayValue?: string;
  onPick: (floorValueId: string | undefined, dayValue: string | undefined) => void;
  carried?: { name: string; definition: string };
}) {
  const starters = values.length ? [] : DAY_VALUE_STARTERS;
  const isStarter = !!dayValue && starters.includes(dayValue);
  const [other, setOther] = useState(!!dayValue && !isStarter);
  const [text, setText] = useState(dayValue && !isStarter ? dayValue : "");
  return (
    <div>
      <p className="mb-3 text-[15px]">{carried ? <>Today I carry <span className="font-serif text-xl">{carried.name}</span></> : "Today's value"}</p>
      <div role="radiogroup" aria-label="Today's value" className="flex flex-wrap gap-2">
        {values.map((v) => (
          <button key={v.id} type="button" role="radio" aria-checked={floorValueId === v.id} className="chip"
            onClick={() => { setOther(false); onPick(floorValueId === v.id ? undefined : v.id, undefined); }}>{v.name}</button>
        ))}
        {starters.map((w) => (
          <button key={w} type="button" role="radio" aria-checked={dayValue === w && !other} className="chip"
            onClick={() => { setOther(false); onPick(undefined, dayValue === w ? undefined : w); }}>{w}</button>
        ))}
        <button type="button" role="radio" aria-checked={other} className="chip"
          onClick={() => { const on = !other; setOther(on); onPick(undefined, on ? text.trim() || undefined : undefined); }}>Other…</button>
      </div>
      {other && (
        <div className="mt-3">
          <label htmlFor="day-value" className="sr-only">Your own value for today</label>
          <input id="day-value" className="field serif" value={text} maxLength={40} placeholder="Today I want to be…" autoFocus
            onChange={(e) => { setText(e.target.value); onPick(undefined, e.target.value.trim() || undefined); }} />
        </div>
      )}
      {carried?.definition && <p className="mt-2 font-serif text-[17px] leading-relaxed text-muted">{carried.definition}</p>}
    </div>
  );
}
