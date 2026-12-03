// Reads /content/quotes/quotes.json, checks every entry against the quote rules, and writes lib/quotes.generated.json.
// Runs with the Library check (npm run library), before every build and dev start. Any rule break stops the build.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const deck = [...readFileSync(join(root, "lib/values.ts"), "utf8").matchAll(/\{ name: "([^"]+)", example:/g)].map((m) => m[1]);
const practiceUnion = readFileSync(join(root, "lib/types.ts"), "utf8").match(/export type PracticeId =([^;]+);/)[1];
const practices = [...practiceUnion.matchAll(/"([a-z_]+)"/g)].map((m) => m[1]);
const QUADRANTS = ["ballast", "grind", "harbor", "fog"];
const THEMES = ["enough", "voice", "values"];
const KINDS = ["quote", "idea"];

// Commonly misattributed to Mark Twain. Matched loosely (case, punctuation and spacing ignored), so a reworded copy is caught too.
const BLOCKLIST = [
  "twenty years from now you will be more disappointed",
  "the two most important days in your life",
  "keep away from people who try to belittle your ambitions",
  "worrying is like paying a debt you don't owe",
  "the secret of getting ahead is getting started",
];
const loose = (s) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const blocked = BLOCKLIST.map(loose);

const { authors, entries } = JSON.parse(readFileSync(join(root, "content/quotes/quotes.json"), "utf8"));
const errors = [];
const authorIds = new Set();
for (const a of authors) {
  for (const k of ["id", "name", "tradition", "blurb"]) if (!a[k]) errors.push(`author ${a.id ?? "?"}: missing "${k}"`);
  if (typeof a.idea_only !== "boolean") errors.push(`author ${a.id}: "idea_only" must be true or false`);
  if (authorIds.has(a.id)) errors.push(`duplicate author ${a.id}`);
  authorIds.add(a.id);
}
const byAuthor = new Map(authors.map((a) => [a.id, a]));

const ids = new Set();
const lessonCount = new Map(practices.map((p) => [p, 0]));
for (const e of entries) {
  const bad = (msg) => errors.push(`${e.id ?? "(no id)"}: ${msg}`);
  for (const k of ["id", "text", "kind", "author", "source"]) if (!e[k] || typeof e[k] !== "string") bad(`missing "${k}"`);
  for (const k of ["values", "themes", "quadrants", "lesson_ids"]) if (!Array.isArray(e[k])) bad(`"${k}" must be a list`);
  if (typeof e.verified !== "boolean") bad(`"verified" must be true or false`);
  if (e.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id)) bad(`id must be lowercase-with-dashes`);
  if (ids.has(e.id)) bad(`duplicate id`);
  ids.add(e.id);
  if (!KINDS.includes(e.kind)) bad(`kind must be "quote" or "idea"`);
  const author = byAuthor.get(e.author);
  if (!author) bad(`author "${e.author}" isn't in the authors list`);
  for (const v of e.values ?? []) if (!deck.includes(v)) bad(`value "${v}" isn't in the value deck (lib/values.ts)`);
  for (const t of e.themes ?? []) if (!THEMES.includes(t)) bad(`theme "${t}" must be one of ${THEMES.join(", ")}`);
  if (!(e.values?.length || e.themes?.length)) bad(`needs at least one value or theme`);
  if (!e.quadrants?.length) bad(`needs at least one quadrant`);
  for (const q of e.quadrants ?? []) if (!QUADRANTS.includes(q)) bad(`quadrant "${q}" must be one of ${QUADRANTS.join(", ")}`);
  for (const l of e.lesson_ids ?? []) {
    if (!practices.includes(l)) bad(`lesson "${l}" isn't a practice`);
    else lessonCount.set(l, lessonCount.get(l) + 1);
  }
  const text = e.text ?? "";
  // An idea is never shown as someone's words, so it can't carry quotation marks of its own.
  if (e.kind === "idea" && /["“”„«»]/.test(text)) bad(`an idea can't contain quotation marks`);
  if (e.kind === "quote" && /^["“]|["”]$/.test(text.trim())) bad(`leave the quotation marks off; the app adds them`);
  // Living or recently published authors: ideas only, unless the owner adds an exact quote with its source and marks it.
  if (author?.idea_only && e.kind === "quote" && !(e.verified && e.added_by === "owner")) bad(`${author.name}: ideas only, unless you add the exact quote yourself (verified: true, added_by: "owner")`);
  const l = loose(text);
  for (const b of blocked) if (l.includes(b) || b.includes(l)) bad(`on the misattribution blocklist ("${b}…")`);
}
for (const [lesson, n] of lessonCount) if (n < 3 || n > 5) errors.push(`lesson ${lesson} has ${n} linked entries; it needs 3 to 5`);

if (errors.length) {
  console.error(`Quotes: ${errors.length} problem${errors.length === 1 ? "" : "s"}\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
writeFileSync(join(root, "lib/quotes.generated.json"), JSON.stringify({ authors, entries }, null, 2) + "\n");
const unverified = entries.filter((e) => !e.verified).length;
console.log(`Quotes: ${entries.length} entries OK (${entries.filter((e) => e.kind === "quote").length} quotes, ${unverified} to confirm) → lib/quotes.generated.json`);
