"use client";
import { useEffect, useState } from "react";
import { ensureQuoteView } from "@/lib/store";
import { attribution, authorName, entryById, sourceLine, type QuoteEntry } from "@/lib/quotes";
import type { Quadrant } from "@/lib/quadrant";
import type { PracticeId } from "@/lib/types";
import Sheet from "./Sheet";

/**
 * One entry from the quote bank. A quote is in quotation marks with its author; an idea never is, and reads "After X".
 * Tap to see the source.
 */
export function QuoteCard({ entry }: { entry: QuoteEntry }) {
  const [open, setOpen] = useState(false);
  const who = authorName(entry);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block w-full border-l-2 border-brass pl-4 text-left"
        aria-label={`${entry.kind === "quote" ? `Quote from ${who}` : `An idea after ${who}`}. Show the source.`}
        data-quote-id={entry.id}
        data-kind={entry.kind}
      >
        {entry.kind === "quote" ? (
          <span className="block font-serif text-[17px] leading-relaxed">“{entry.text}”</span>
        ) : (
          <span className="block font-serif text-[17px] leading-relaxed">{entry.text}</span>
        )}
        <span className="mt-2 block text-xs text-muted">{attribution(entry)}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Source">
        <p className="font-serif text-lg">{sourceLine(entry)}</p>
        <p className="mt-3 text-[15px] text-muted">
          {entry.kind === "quote"
            ? "Exact words, from the source above."
            : `An idea from ${who}, in Ballast's words. Not a quotation, and not an endorsement.`}
          {!entry.verified && " Not yet checked against the source."}
        </p>
      </Sheet>
    </>
  );
}

/** Today's entry for this lesson: picked once per day and lesson, and never one you've seen in the last 21 days. */
export function QuoteOfDay({ today, practice, value, quadrant, favorites }: { today: string; practice: PracticeId; value?: string; quadrant?: Quadrant; favorites?: string[] }) {
  const [id, setId] = useState<string | null>(null);
  const favKey = (favorites ?? []).join(",");
  useEffect(() => {
    let live = true;
    setId(null);
    void ensureQuoteView({ today, practice, value, quadrant, favorites: favKey ? favKey.split(",") : [] }).then((v) => { if (live) setId(v?.quoteId ?? null); });
    return () => { live = false; };
    // value and quadrant only matter for the first pick of the day; after that the saved one is shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today, practice]);
  const entry = id ? entryById(id) : undefined;
  return entry ? <div className="fade-in"><QuoteCard entry={entry} /></div> : null;
}
