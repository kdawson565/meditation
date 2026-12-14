"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useEntries } from "@/lib/hooks";
import { formatShort } from "@/lib/dates";
import { EVIDENCE_LABEL, evidenceItems, type EvidenceKind } from "@/lib/evidence";
import HorizonLine from "@/components/HorizonLine";

const PAGE = 30;

/** Your evidence file: what you've kept, done and been told, in your own words. For hard days, or any day. */
export default function EvidencePage() {
  const entries = useEntries();
  const items = useMemo(() => evidenceItems(entries ?? []), [entries]);
  const [kind, setKind] = useState<EvidenceKind | "all">("all");
  const [shown, setShown] = useState(PAGE);
  if (!entries) return null;
  const kinds = (Object.keys(EVIDENCE_LABEL) as EvidenceKind[]).filter((k) => items.some((i) => i.kind === k));
  const list = items.filter((i) => kind === "all" || i.kind === kind);

  return (
    <div className="fade-in space-y-8">
      <header>
        <p className="eyebrow">Your evidence file</p>
        <h1 className="mt-2 font-serif text-3xl">Your worth isn't on the scoreboard.</h1>
        <p className="mt-2 font-serif text-lg text-muted">A ship's worth isn't its last voyage. It's how it's built.</p>
        <HorizonLine className="mt-4" tick={0.3} />
        <p className="mt-4 text-[15px] text-muted">What you've kept, done and been told, in your own words. It fills from Evidence file, A promise to yourself, Let it land, Name the critic and Worth, not won.</p>
      </header>

      {items.length === 0 ? (
        <p className="text-[15px]">Nothing here yet. It fills on its own as you practice. <Link href="/today?practice=let_it_land" className="text-brass-ink underline underline-offset-4">Let it land</Link> is a gentle place to start.</p>
      ) : (
        <>
          {kinds.length > 1 && (
            <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
              {(["all", ...kinds] as const).map((k) => (
                <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setShown(PAGE); }} className={`min-h-[44px] rounded-full border px-4 text-sm transition-colors duration-calm ${kind === k ? "border-deep bg-deep text-on-deep" : "border-line text-muted hover:text-ink"}`}>
                  {k === "all" ? "All" : EVIDENCE_LABEL[k]}
                </button>
              ))}
            </div>
          )}
          <ul className="space-y-3" aria-label="Evidence">
            {list.slice(0, shown).map((i) => (
              <li key={i.id + i.kind} className="card-quiet !p-4">
                <p className="text-sm text-muted">{EVIDENCE_LABEL[i.kind]} · {formatShort(i.date)}</p>
                <p className="mt-1 whitespace-pre-line font-serif text-lg leading-relaxed">{i.text}</p>
                {i.detail && <p className="mt-1 text-sm text-muted">{i.detail}</p>}
              </li>
            ))}
          </ul>
          {list.length > shown && <button className="btn-quiet -ml-3 rounded-full text-sm" onClick={() => setShown((n) => n + PAGE)}>Show earlier</button>}
        </>
      )}
    </div>
  );
}
