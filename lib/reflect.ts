import type { Checkin, Entry, Value } from "./types";
import { PRACTICES } from "./practices";
import { ENTRIES, authorName } from "./quotes";

/** "A", "A and B", "A, B and C" */
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** A plain, honest on-device reflection used when AI is off or unavailable. Numbers only, no spin. */
export function localReflection(days: Checkin[], entries: Entry[], lenses?: string[], values?: Value[]): string {
  if (days.length === 0 && entries.length === 0) return "There isn't enough from this week to say much yet. A few days of dials and entries and there will be something here.";
  const d = avg(days.map((c) => c.drive));
  const p = avg(days.map((c) => c.peace));
  const parts: string[] = [];
  parts.push(`You checked in on ${days.length} ${days.length === 1 ? "day" : "days"} and wrote ${entries.length} ${entries.length === 1 ? "entry" : "entries"}.${d != null && p != null ? ` Drive averaged ${d.toFixed(1)} and Peace ${p.toFixed(1)}.` : ""}`);

  const byDate = new Map(days.map((c) => [c.localDate, c]));
  const high = days.filter((c) => c.drive >= 7);
  if (high.length >= 2) {
    const pHigh = avg(high.map((c) => c.peace))!;
    parts.push(`On the ${high.length} days Drive was 7 or above, Peace averaged ${pHigh.toFixed(1)}.`);
  }

  const voiced = days.filter((c) => c.voice != null);
  if (voiced.length >= 3) {
    const v = avg(voiced.map((c) => c.voice!))!;
    const kind = voiced.filter((c) => c.voice! >= 7);
    parts.push(`Your Voice averaged ${v.toFixed(1)}${kind.length >= 2 ? `, and on the ${kind.length} days it was 7 or above, Peace averaged ${avg(kind.map((c) => c.peace))!.toFixed(1)} and Drive ${avg(kind.map((c) => c.drive))!.toFixed(1)}` : ""}.`);
  }

  // Values: which showed up in evidence lines, which were quiet. Quiet is normal; returning is the practice.
  const core = (values ?? []).filter((v) => v.core);
  if (core.length) {
    const lived = days.filter((c) => c.evidence?.trim());
    const count = (id: string) => lived.filter((c) => c.floorValueId === id).length;
    const shown = core.filter((v) => count(v.id) > 0).sort((a, b) => count(b.id) - count(a.id));
    const quiet = core.filter((v) => count(v.id) === 0);
    if (shown.length) {
      parts.push(`You noted living a value on ${lived.length} ${lived.length === 1 ? "day" : "days"}, most often ${shown[0].name}${shown.length > 1 ? `, then ${list(shown.slice(1).map((v) => v.name))}` : ""}.`);
      const other = days.filter((c) => !c.evidence?.trim());
      if (lived.length >= 2 && other.length >= 2) parts.push(`On those days Peace averaged ${avg(lived.map((c) => c.peace))!.toFixed(1)}, and ${avg(other.map((c) => c.peace))!.toFixed(1)} on the rest. A week is a small sample.`);
      if (quiet.length) parts.push(`${list(quiet.map((v) => v.name))} ${quiet.length === 1 ? "was" : "were"} quiet this week. Drift is normal. If you like, carry ${quiet[0].name} one day next week.`);
    } else {
      parts.push("No value moments noted this week. That's fine. Coming back is the practice.");
    }
  }

  const tagPeace = new Map<string, number[]>();
  for (const e of entries) {
    const c = byDate.get(e.localDate);
    if (!c) continue;
    for (const t of e.tags) tagPeace.set(t, [...(tagPeace.get(t) ?? []), c.peace]);
  }
  const tags = [...tagPeace.entries()].filter(([, v]) => v.length >= 2).map(([t, v]) => [t, avg(v)!] as const).sort((a, b) => b[1] - a[1]);
  if (tags.length >= 2 && tags[0][1] - tags[tags.length - 1][1] >= 1) {
    parts.push(`Peace was highest on days you wrote about #${tags[0][0]} (${tags[0][1].toFixed(1)}) and lowest around #${tags[tags.length - 1][0]} (${tags[tags.length - 1][1].toFixed(1)}). A week is a small sample, so treat that as a hint.`);
  }

  const lifts = entries.map((e) => ({ e, c: byDate.get(e.localDate) })).filter((x) => x.c?.peaceAfter).map((x) => ({ k: x.e.practice, lift: x.c!.peaceAfter! - x.c!.peace }));
  if (lifts.length) {
    const best = lifts.sort((a, b) => b.lift - a.lift)[0];
    if (best.lift > 0) parts.push(`${PRACTICES[best.k].title} came with the biggest Peace lift at close (+${best.lift}).`);
  }
  const practiceCounts = new Map<string, number>();
  entries.forEach((e) => practiceCounts.set(e.practice, (practiceCounts.get(e.practice) ?? 0) + 1));
  const unused = Object.values(PRACTICES).find((x) => !practiceCounts.has(x.id) && !x.optIn && !x.showEnough && !x.hidden && (!x.needsValues || core.length > 0));
  if (unused) parts.push(`One thing to try next week: ${unused.title}. You haven't used it lately.`);
  // one idea from the bank (never a quotation inside prose), favorites first, rotating by week
  const fav = new Set(lenses ?? []);
  const ideas = ENTRIES.filter((e) => e.kind === "idea" && (!fav.size || fav.has(e.author)));
  const pool = ideas.length ? ideas : ENTRIES.filter((e) => e.kind === "idea");
  const week = entries[0]?.localDate ?? "week";
  const idea = pool.length ? pool[[...week].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % pool.length] : undefined;
  if (idea) parts.push(`An idea from ${authorName(idea)}: ${idea.text}`);
  return parts.join(" ");
}
