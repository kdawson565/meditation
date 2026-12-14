"use client";
import { useState } from "react";
import { setPromiseResult } from "@/lib/store";
import type { Entry, PromiseResult } from "@/lib/types";

const CHOICES: [PromiseResult, string][] = [["kept", "Kept"], ["changed", "Changed course"]];

/**
 * Mark a promise to yourself: kept, or changed course. There's no third state. Not marking it is just not marking it.
 * Used on the Night screen (tonight's promise) and, once, the next morning if the evening was skipped.
 */
export function PromiseMark({ entry, heading, quiet }: { entry: Entry; heading: string; quiet?: boolean }) {
  const [note, setNote] = useState(entry.promiseNote ?? "");
  const pick = (r: PromiseResult) => void setPromiseResult(entry.id, { promiseResult: entry.promiseResult === r ? undefined : r });
  const id = `promise-${entry.id}`;
  return (
    <section aria-labelledby={`${id}-h`} className={quiet ? "card-quiet space-y-3 !p-4" : "space-y-3"}>
      <div>
        <h2 id={`${id}-h`} className={quiet ? "eyebrow" : "font-serif text-xl"}>{heading}</h2>
        <p className="mt-1 font-serif text-lg">{entry.body}</p>
      </div>
      <div role="group" aria-label="How it went" className="flex flex-wrap gap-2">
        {CHOICES.map(([r, label]) => (
          <button key={r} type="button" aria-pressed={entry.promiseResult === r} onClick={() => pick(r)} className={`min-h-[44px] rounded-full border px-4 text-sm transition-colors duration-calm ${entry.promiseResult === r ? "border-deep bg-deep text-on-deep" : "border-line text-muted hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>
      {entry.promiseResult && (
        <div className="fade-in">
          <label htmlFor={`${id}-note`} className="mb-2 block text-[15px]">Why, if you like <span className="text-muted">(optional)</span></label>
          <input id={`${id}-note`} className="field serif" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => note.trim() !== (entry.promiseNote ?? "") && void setPromiseResult(entry.id, { promiseNote: note.trim() || undefined })} placeholder={entry.promiseResult === "kept" ? "It mattered because…" : "I chose to… instead"} />
          <p className="mt-2 text-sm text-muted">{entry.promiseResult === "kept" ? "Kept. It goes into your evidence file." : "Changing course is a decision too."}</p>
        </div>
      )}
    </section>
  );
}
