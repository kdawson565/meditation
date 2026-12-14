import type { Entry, PracticeId } from "./types";
import { availablePractices, PRACTICES } from "./practices";
import { daysBetween } from "./dates";
import { quadrantOf } from "./quadrant";

export interface Suggestion {
  practice: PracticeId;
  reason: string;
}

/** Why each self-worth practice, in words about the practice. Never about the Voice score. */
const WORTH_REASONS: Partial<Record<PracticeId, string>> = {
  advocate_reply: "This one sorts what's true from what's loud.",
  evidence_file: "Facts help more than pep talk. This one collects them.",
  use_name: "Talking yourself through something by name gives you a little distance.",
  self_friend: "This one keeps your standards and drops the self-attack.",
  worth_not_won: "A record of something you're proud of, apart from any result.",
  why_it_matters: "A few sentences on why one of your values is yours.",
  promise: "One small promise to yourself, marked tonight.",
  standards: "Keep the bar. Drop the condition.",
  let_it_land: "Something kind someone said, kept instead of deflected.",
  strengths: "One strength that showed up today, even in something small.",
};

/** Rule-based, transparent selection. (Phase 3 will let Claude weigh in; the reasons stay human-readable.) */
export function suggestPractice(opts: {
  drive: number;
  peace: number;
  today: string;
  entries: Entry[];
  mid: { drive: number; peace: number };
  countedDays?: boolean;
  hasEnough?: boolean;
  voice?: number;
  /** Sails marked "Not sure" in the last two weeks */
  unsureSails?: number;
  /** the latest Sail didn't land */
  setback?: boolean;
  hasValues?: boolean;
  /** the support note showed today: no practice that faces the inner critic for the rest of the day */
  supportDay?: boolean;
}): Suggestion {
  const { drive, peace, today, entries, mid } = opts;
  const pool = availablePractices({ countedDays: !!opts.countedDays, hasEnough: !!opts.hasEnough, hasValues: !!opts.hasValues }).filter((p) => !(opts.supportDay && PRACTICES[p].criticFacing));
  const q = quadrantOf(drive, peace, mid);

  const lastUsed = (p: PracticeId) => {
    const hit = entries.filter((e) => e.practice === p && !e.deletedAt).sort((a, b) => (a.localDate < b.localDate ? 1 : -1))[0];
    return hit ? daysBetween(hit.localDate, today) : 999;
  };

  // Voice at 4 or lower: the self-worth practices come first, ahead of anything due. The reasons describe the practice,
  // never the score. After a Sail that didn't land, "Why it matters" goes back to a value.
  if (opts.voice != null && opts.voice <= 4) {
    if (opts.setback && pool.includes("why_it_matters") && lastUsed("why_it_matters") >= 3)
      return { practice: "why_it_matters", reason: "Your last Sail didn't land. This one goes back to why one of your values is yours." };
    const worth = pool
      .filter((p) => PRACTICES[p].worth && WORTH_REASONS[p])
      .map((p) => ({ p, gap: lastUsed(p) }))
      .sort((a, b) => b.gap - a.gap);
    if (worth.length) return { practice: worth[0].p, reason: WORTH_REASONS[worth[0].p]! };
  }

  // A Sail that didn't land: the result moved, the value didn't.
  if (opts.setback && pool.includes("values_not_outcomes") && lastUsed("values_not_outcomes") >= 3)
    return { practice: "values_not_outcomes", reason: "Your last Sail didn't land. The result was never fully yours to steer. The value you kept was." };

  // Occasional practices: surfaced when they're due, not every day.
  const dayOfMonth = Number(today.slice(8, 10));
  if (pool.includes("drift_check") && dayOfMonth <= 7 && lastUsed("drift_check") >= 25)
    return { practice: "drift_check", reason: "A new month. A quiet look at where the last one went, with no score attached." };
  if (pool.includes("enough_line") && lastUsed("enough_line") >= 14 && q !== "fog")
    return { practice: "enough_line", reason: "It's been a couple of weeks since you looked at your Enough Line. Worth a check, hungry or not." };
  if (pool.includes("counted_days") && lastUsed("counted_days") >= 10 && peace >= 5)
    return { practice: "counted_days", reason: "You asked for these now and then. A gentle one, if the day has room." };

  // A gentle offer, never a verdict on the goal: two or more Sails lately that didn't connect to a value.
  if (pool.includes("whose_hunger") && (opts.unsureSails ?? 0) >= 2 && lastUsed("whose_hunger") >= 10)
    return { practice: "whose_hunger", reason: "A few of your recent Sails didn't clearly connect to a value. That's fine. This one helps sort which ambitions are yours." };

  if (pool.includes("control") && lastUsed("control") >= 6 && (q === "grind" || q === "fog"))
    return { practice: "control", reason: "Drive is up and Peace is down, which is often a sign of carrying things that aren't yours to move. This one sorts them." };
  if (pool.includes("values_conflict") && lastUsed("values_conflict") >= 14 && q === "grind")
    return { practice: "values_conflict", reason: "Pushing hard and not settled. Often that's two of your values pulling different ways. This one looks for a move that honors both." };
  if (pool.includes("whose_hunger") && lastUsed("whose_hunger") >= 10 && q === "grind")
    return { practice: "whose_hunger", reason: "Pushing hard and not feeling settled. Worth checking whether this hunger is fully yours." };
  if (pool.includes("play") && lastUsed("play") >= 6 && (q === "grind" || q === "ballast"))
    return { practice: "play", reason: "Today isn't only a route to results. Pick one thing to do for its own sake." };

  const preferences: Record<string, [PracticeId, string][]> = {
    grind: [
      ["mental_subtraction", "Drive is outrunning Peace today. Subtracting something is the quickest way to feel what you already have."],
      ["past_self", "Drive is outrunning Peace today. Looking back at what you once hoped for can steady things."],
      ["held_value", "Drive is outrunning Peace today. Remembering what holding a value has already bought you can steady things."],
      ["standards", "Drive is outrunning Peace today. Worth checking whether a high standard has quietly become a condition."],
    ],
    fog: [
      ["past_self", "Low on both today. This one is gentle and asks very little."],
      ["win_thank", "Low on both today. Naming one small thing that went right, and who helped, is enough."],
      ["one_move", "Low on both today. One small, real step is enough to get things moving."],
      ["easier_self", "Low on both today. A gentle one: what made it a little easier to be yourself."],
      ["worth_not_won", "Low on both today. A gentle one: something you're proud of that no result decides."],
      ["let_it_land", "Low on both today. A gentle one: something kind someone said to you."],
    ],
    harbor: [
      ["one_move", "Settled, but Drive is low. A good moment to pick one real step and take it."],
      ["future_pull", "Settled, but Drive is low. Calm is a good place to ask what you'd regret not trying."],
      ["grind", "Peace is running ahead of Drive today. A good moment to look at a hard thing from the other side."],
      ["win_thank", "Peace is high. A good moment to name a recent win and what's underneath it."],
      ["invisible_chain", "Peace is high. A good moment to trace the people behind something ordinary."],
      ["lived_value", "Peace is high. A good moment to notice someone who lived one of your values in front of you."],
      ["strengths", "Peace is high. A good moment to notice a strength that showed up today."],
    ],
    ballast: [
      ["win_thank", "Settled and hungry. A good day to credit what's carrying you."],
      ["invisible_chain", "Settled and hungry. A good day to notice how many people your ordinary day rests on."],
      ["grind", "Settled and hungry. A good day to file today's struggle as something you'll be glad of."],
      ["future_pull", "Settled and hungry. A good day to aim at something worth attempting."],
      ["lived_value", "Settled and hungry. A good day to notice who showed you one of your values."],
      ["held_value", "Settled and hungry. A good day to count what holding to a value has given you."],
      ["promise", "Settled and hungry. A good day to make one small promise to yourself and keep it."],
    ],
  };

  const ranked = preferences[q]
    .filter(([p]) => pool.includes(p))
    .map(([p, reason]) => ({ p, reason, gap: lastUsed(p) }))
    .filter((x) => x.gap >= 2)
    .sort((a, b) => b.gap - a.gap);
  if (ranked.length) return { practice: ranked[0].p, reason: ranked[0].reason };

  const fallback = [...pool].sort((a, b) => lastUsed(b) - lastUsed(a))[0];
  return { practice: fallback, reason: "It's been a little while since you did this one." };
}
