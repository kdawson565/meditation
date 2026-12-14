import { z } from "zod";
import { aiFailure, AIError, capSentences, grounded, identify, namesAThinker, onlyRetrieved, usesALabel, recordUsage, renderCards, usageSince } from "@/lib/ai-server";
import { cleanValues, parseBody, QuadrantIn, ValueIn, valuesBlock } from "@/lib/ai-shared";
import { retrieve } from "@/lib/library";
import { quoteCandidates } from "@/lib/quotes";
import type { PracticeId } from "@/lib/types";

const In = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  floor: ValueIn.optional(),
  values: z.array(ValueIn).max(10).default([]),
  quadrant: QuadrantIn,
  recentPractices: z.array(z.string()).max(30).default([]),
  recentlyShown: z.array(z.string()).max(30).default([]),
  recentQuotes: z.array(z.string()).max(80).default([]),
  voice: z.number().int().min(1).max(10).optional(),
});
const Out = z.object({ text: z.string(), card_id: z.string(), quote_id: z.string() });

const RULES = `Task: today's Bearing. Two sentences, 20 to 45 words in all.
- Tie the value they carry today, in their own terms (use their definition if they gave one), to the idea of exactly ONE card.
- First sentence: their value, today. Second sentence: the card's idea as something small to notice or try today.
- If they carry no value today, tie how the day feels (the quadrant) to one card instead.
- Do not repeat the card's title. Do not ask a question. Return the id of the one card you used as card_id.
- <quotes> holds a few lines from Ballast's quote bank, without their authors. If one clearly fits today, return its id as quote_id; otherwise return "". The app shows that line itself, so never repeat, complete, paraphrase or refer to it in your two sentences, and never write a quote of your own.`;

/** One Bearing a day: two sentences tying today's Floor value to one Library card. */
export async function POST(req: Request) {
  const id = await identify(req);
  if ("blocked" in id) return id.blocked;
  const b = await parseBody(req, In);
  if (b instanceof Response) return b;
  try {
    if ((await usageSince(id.who, "bearing", 24)).count >= 3) return Response.json({ error: "daily_cap" }, { status: 429 });
    const values = cleanValues(b.values);
    const floor = b.floor ? cleanValues([b.floor])[0] : undefined;
    const cards = retrieve({ value: floor?.name, otherValues: values.map((v) => v.name), quadrant: b.quadrant, recentPractices: b.recentPractices as PracticeId[], recentlyShown: b.recentlyShown, seed: b.date, voice: b.voice });
    // up to 3 bank entries the server chose; the model sees text and id only, never the author
    const quotes = quoteCandidates({ value: floor?.name, quadrant: b.quadrant, seed: b.date, exclude: b.recentQuotes });
    const quoteBlock = `<quotes>\n${quotes.map((q) => `<quote id="${q.id}">${q.text}</quote>`).join("\n")}\n</quotes>`;
    const user = `${renderCards(cards)}\n\n${quoteBlock}\n\n<person>\n${valuesBlock(values, floor)}\n${b.quadrant ? `Today's dials put them in: ${b.quadrant}` : ""}\n</person>`;
    const out = await grounded({ feature: "bearing", rules: RULES, schema: Out, maxTokens: 400, messages: [{ role: "user", content: user }] });
    const cardIds = onlyRetrieved([out.card_id], cards);
    const text = capSentences(out.text, 2);
    if (!cardIds.length) throw new AIError("ungrounded", `card id not retrieved: ${out.card_id}`);
    const named = namesAThinker(text);
    if (named) throw new AIError("ungrounded", `named ${named}`);
    const label = usesALabel(text);
    if (label) throw new AIError("ungrounded", `used a label: ${label}`);
    // only an id the server offered; and the model's own sentences mustn't carry the line's words
    const quote = quotes.find((q) => q.id === out.quote_id);
    if (quote && echoes(text, quote.text)) throw new AIError("ungrounded", `echoed quote ${quote.id}`);
    await recordUsage(id.who, "bearing");
    return Response.json({ text, cardIds, quoteId: quote?.id });
  } catch (e) {
    return aiFailure(e, "bearing");
  }
}

/** True if the text shares a run of 5 or more words with the line. */
function echoes(text: string, line: string) {
  const w = (s: string) => s.toLowerCase().replace(/[^a-z' ]+/g, " ").split(/\s+/).filter(Boolean);
  const t = ` ${w(text).join(" ")} `;
  const l = w(line);
  for (let i = 0; i + 5 <= l.length; i++) if (t.includes(` ${l.slice(i, i + 5).join(" ")} `)) return true;
  return false;
}
