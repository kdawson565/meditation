import data from "./quotes.generated.json";
import { addDays } from "./dates";
import type { Quadrant } from "./quadrant";
import type { PracticeId, QuoteView } from "./types";

/**
 * The quote bank (/content/quotes/quotes.json), checked at build time by scripts/build-quotes.mjs.
 *
 * - kind "quote": exact words. Shown in quotation marks with the author.
 * - kind "idea": Ballast's paraphrase. Never in quotation marks, never as someone's words: "After Warren Buffett".
 *
 * Nothing here writes or edits a quote. The AI may point to an entry by id; the app shows the entry from the bank.
 */
export interface QuoteAuthor {
  id: string;
  name: string;
  tradition: string;
  blurb: string;
  /** living or recently published: ideas only, unless the owner adds an exact quote */
  idea_only: boolean;
}

export interface QuoteEntry {
  id: string;
  kind: "quote" | "idea";
  author: string;
  text: string;
  source: string;
  values: string[];
  themes: ("enough" | "voice" | "values")[];
  quadrants: Quadrant[];
  lesson_ids: PracticeId[];
  verified: boolean;
  added_by?: "owner";
}

export const AUTHORS = data.authors as QuoteAuthor[];
export const ENTRIES = data.entries as QuoteEntry[];
const ENTRY = new Map(ENTRIES.map((e) => [e.id, e]));
const AUTHOR = new Map(AUTHORS.map((a) => [a.id, a]));
export const entryById = (id: string) => ENTRY.get(id);
export const authorById = (id: string) => AUTHOR.get(id);
export const authorName = (e: QuoteEntry) => AUTHOR.get(e.author)?.name ?? e.author;

/** "Mark Twain" for a quote, "After Warren Buffett" for an idea. */
export const attribution = (e: QuoteEntry) => (e.kind === "quote" ? authorName(e) : `After ${authorName(e)}`);
/** "Mark Twain, Following the Equator, 1897" */
export const sourceLine = (e: QuoteEntry) => `${authorName(e)}, ${e.source}`;

/** A favorite author comes up this many times as often. */
const FAVORITE_WEIGHT = 3;
/** Never the same entry twice within this many days, across every lesson... */
export const FRESH_DAYS = 21;
/** ...unless the pool runs low, then this many. */
export const RELAXED_DAYS = 14;

function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return h >>> 0;
}

export interface PickInput {
  today: string;
  practice: PracticeId;
  /** today's value, by name (a core value or a word for today) */
  value?: string;
  quadrant?: Quadrant;
  /** favorite author ids (profile.lenses) */
  favorites?: string[];
  /** everything seen before, from the quoteViews table */
  seen: Pick<QuoteView, "quoteId" | "localDate">[];
}

/**
 * Today's entry for a lesson. The first rule that finds anything wins, and it never errors:
 * 1. linked to this lesson, not seen in 21 days
 * 2. matching today's value or quadrant, not seen in 21 days
 * 3. anything not seen in 21 days
 * 4. only if the whole bank has been seen in 21 days: the same three steps at 14 days
 * 5. whatever was seen longest ago
 * So the 21-day rule holds across every lesson for as long as the bank allows.
 * Within a rule: today's value +3, today's quadrant +2, a favorite author ×3; a hash of the date breaks ties.
 */
export function pickQuote(input: PickInput, pool: QuoteEntry[] = ENTRIES): QuoteEntry | null {
  if (!pool.length) return null;
  const last = new Map<string, string>();
  for (const v of input.seen) if ((last.get(v.quoteId) ?? "") < v.localDate) last.set(v.quoteId, v.localDate);
  const fresh = (e: QuoteEntry, days: number) => { const d = last.get(e.id); return !d || d <= addDays(input.today, -days); };
  const value = input.value?.trim().toLowerCase();
  const valueMatch = (e: QuoteEntry) => !!value && e.values.some((v) => v.toLowerCase() === value);
  const quadMatch = (e: QuoteEntry) => !!input.quadrant && e.quadrants.includes(input.quadrant);
  const fav = new Set(input.favorites ?? []);
  const score = (e: QuoteEntry) => (1 + (valueMatch(e) ? 3 : 0) + (quadMatch(e) ? 2 : 0)) * (fav.has(e.author) ? FAVORITE_WEIGHT : 1);
  const best = (list: QuoteEntry[]) =>
    list.length ? [...list].sort((a, b) => score(b) - score(a) || hash(input.today + a.id) - hash(input.today + b.id))[0] : null;
  const linked = pool.filter((e) => e.lesson_ids.includes(input.practice));
  return (
    best(linked.filter((e) => fresh(e, FRESH_DAYS))) ??
    best(pool.filter((e) => (valueMatch(e) || quadMatch(e)) && fresh(e, FRESH_DAYS))) ??
    best(pool.filter((e) => fresh(e, FRESH_DAYS))) ??
    best(linked.filter((e) => fresh(e, RELAXED_DAYS))) ??
    best(pool.filter((e) => (valueMatch(e) || quadMatch(e)) && fresh(e, RELAXED_DAYS))) ??
    best(pool.filter((e) => fresh(e, RELAXED_DAYS))) ??
    [...pool].sort((a, b) => (last.get(a.id) ?? "").localeCompare(last.get(b.id) ?? "") || hash(input.today + a.id) - hash(input.today + b.id))[0]
  );
}

export const quoteViewId = (localDate: string, practice: PracticeId | "bearing") => `qv-${localDate}-${practice}`;

/** Candidates for the AI to point to (by id only): today's lesson pool first, then value and quadrant matches. */
export function quoteCandidates(opts: { practice?: PracticeId; value?: string; quadrant?: Quadrant; n?: number; seed: string; exclude?: string[] }) {
  const skip = new Set(opts.exclude ?? []);
  const value = opts.value?.toLowerCase();
  const s = (e: QuoteEntry) => (opts.practice && e.lesson_ids.includes(opts.practice) ? 4 : 0) + (value && e.values.some((v) => v.toLowerCase() === value) ? 3 : 0) + (opts.quadrant && e.quadrants.includes(opts.quadrant) ? 2 : 0);
  return ENTRIES.filter((e) => !skip.has(e.id)).sort((a, b) => s(b) - s(a) || hash(opts.seed + a.id) - hash(opts.seed + b.id)).slice(0, opts.n ?? 3);
}
