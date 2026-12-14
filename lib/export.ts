import { db } from "./db";
import { PRACTICES } from "./practices";
import { formatFull } from "./dates";
import { cardById } from "./library";

export async function exportJSON() {
  const [profile, checkins, entries, ledger, audits, thanks, reflections, values] = await Promise.all([db.profile.get("me"), db.checkins.toArray(), db.entries.toArray(), db.ledger.toArray(), db.audits.toArray(), db.thanks.toArray(), db.reflections.toArray(), db.values.orderBy("position").toArray()]);
  const strip = <T extends { dirty?: unknown }>(x: T) => {
    const { dirty: _d, ...rest } = x;
    void _d;
    return rest;
  };
  return JSON.stringify(
    {
      app: "ballast",
      exportedAt: new Date().toISOString(),
      profile: profile ? strip(profile) : null,
      checkins: checkins.map(strip),
      entries: entries.filter((e) => !e.deletedAt).map(strip),
      ledger: ledger.filter((i) => !i.deletedAt).map(strip),
      audits: audits.map(strip),
      thanks: thanks.filter((t) => !t.deletedAt).map(strip),
      reflections: reflections.map(strip),
      values: values.map(strip),
      // the cards themselves live in the app; the export carries each saved card's full text so it stands alone
      // what the AI wrote: Bearings, Ask Ballast sessions, season reviews (weekly reflections are above)
      // the Night ritual: evenings by date, and the shutdown lists
      nights: (await db.nights.orderBy("localDate").toArray()).map(strip),
      loops: (await db.loops.toArray()).filter((l) => !l.deletedAt).map(strip),
      // which quote-bank entries were shown, and when (the entries themselves live in the app)
      quoteViews: (await db.quoteViews.orderBy("localDate").toArray()).map(strip),
      aiOutputs: (await db.aiOutputs.toArray()).filter((o) => !o.deletedAt).map(strip),
      savedCards: (await db.savedCards.toArray()).filter((c) => !c.deletedAt).map((c) => ({ ...strip(c), card: cardById(c.id) ?? null })),
    },
    null,
    2,
  );
}

export async function exportMarkdown() {
  const [profile, checkins, entries, ledger, audits, thanks, reflections, values] = await Promise.all([db.profile.get("me"), db.checkins.toArray(), db.entries.toArray(), db.ledger.toArray(), db.audits.toArray(), db.thanks.toArray(), db.reflections.toArray(), db.values.orderBy("position").toArray()]);
  const byDate = new Map(checkins.map((c) => [c.localDate, c]));
  const live = entries.filter((e) => !e.deletedAt).sort((a, b) => (a.localDate < b.localDate ? 1 : a.localDate > b.localDate ? -1 : a.createdAt < b.createdAt ? 1 : -1));
  const out: string[] = ["# Ballast journal", ""];
  if (profile) {
    out.push(`Exported ${new Date().toLocaleDateString()} for ${profile.name || "you"}.`, "");
    const e = profile.enough;
    if (e.money || e.health || e.relationships || e.time) {
      out.push("## My Enough Line", "");
      if (e.money) out.push(`- **Money:** ${e.money}`);
      if (e.health) out.push(`- **Health:** ${e.health}`);
      if (e.relationships) out.push(`- **Relationships:** ${e.relationships}`);
      if (e.time) out.push(`- **Time:** ${e.time}`);
      out.push("");
    }
  }
  const core = values.filter((v) => v.core);
  if (core.length) {
    out.push("## My values", "");
    for (const v of core) out.push(`- **${v.name}**${v.definition ? `: ${v.definition}` : ""}`);
    out.push("");
  }
  const vName = (id?: string) => (id === "unsure" ? "Not sure" : values.find((v) => v.id === id)?.name);
  const daysWithValue = [...checkins].filter((c) => c.floorValueId || c.dayValue || c.evidence).sort((a, b) => (a.localDate < b.localDate ? 1 : -1));
  if (daysWithValue.length) {
    out.push("## Values carried", "");
    for (const c of daysWithValue) out.push(`- ${formatFull(c.localDate)}: ${vName(c.floorValueId) ?? c.dayValue ?? "a value"}${c.evidence ? `. ${c.evidence}` : ""}`);
    out.push("");
  }
  const nights = (await db.nights.toArray()).sort((a, b) => (a.localDate < b.localDate ? 1 : -1));
  const loops = (await db.loops.toArray()).filter((l) => !l.deletedAt);
  const evenings = [...new Set([...nights.map((n) => n.localDate), ...loops.map((l) => l.localDate)])].sort().reverse();
  if (evenings.length) {
    out.push("## Evenings", "");
    for (const d of evenings) {
      const n = nights.find((x) => x.localDate === d);
      const ls = loops.filter((l) => l.localDate === d).sort((a, b) => a.position - b.position);
      out.push(`### ${formatFull(d)}`, "");
      if (ls.length) out.push("**Shutdown list**", "", ...ls.map((l) => `- [${l.doneOn ? "x" : " "}] ${l.text}${l.firstMove ? ` (first move: ${l.firstMove})` : ""}`), "");
      const wins = n?.wins.filter((w) => w.trim()) ?? [];
      if (wins.length) out.push("**Wins**", "", ...wins.map((w) => `- ${w}`), "");
      if (n?.connection.trim()) out.push(`**Connection:** ${n.connection}`, "");
      if (n?.drift.trim()) out.push(`**Where I drifted:** ${n.drift}`, "");
    }
  }
  out.push("## Entries", "");
  for (const e of live) {
    const p = PRACTICES[e.practice];
    const c = byDate.get(e.localDate);
    out.push(`### ${formatFull(e.localDate)} · ${p.title}`);
    if (c) out.push(`*Drive ${c.drive} · Peace ${c.peace}${c.peaceAfter ? ` → Peace ${c.peaceAfter}` : ""}${c.driveAfter ? `, Drive ${c.driveAfter} after` : ""}*`);
    out.push("");
    for (const f of p.fields) if (e.fields[f.key]) out.push(`**${f.label}**`, "", e.fields[f.key], "");
    if (e.promiseResult) out.push(`**Tonight:** ${e.promiseResult === "kept" ? "Kept" : "Changed course"}${e.promiseNote ? `. ${e.promiseNote}` : ""}`, "");
    if (e.sail) out.push(`**Sail:** ${e.sail}${vName(e.sailValue) ? ` (serves: ${vName(e.sailValue)})` : ""}`, "");
    if (e.floor) out.push(`**Floor:** ${e.floor}`, "");
    if (e.tags.length) out.push(`Tags: ${e.tags.map((t) => `#${t}`).join(" ")}`, "");
    if (e.resurfaceOn) out.push(`Check back: ${formatFull(e.resurfaceOn)}`, "");
  }
  const liveLedger = ledger.filter((i) => !i.deletedAt);
  if (liveLedger.length) {
    out.push("## Ledger", "");
    for (const w of liveLedger.filter((i) => i.kind === "want")) {
      out.push(`- **I want:** ${w.text}${w.arrivedOn ? ` (reached ${formatFull(w.arrivedOn)})` : ""}`);
      for (const a of liveLedger.filter((i) => i.wantId === w.id)) out.push(`  - I already have: ${a.text}`);
      for (const au of audits.filter((x) => x.wantId === w.id && x.answeredAt)) out.push(`  - Day ${au.days} audit: glow ${au.glow}/10${au.note ? `, "${au.note}"` : ""}`);
    }
    for (const a of liveLedger.filter((i) => i.kind === "asset" && !i.wantId)) out.push(`- **I already have:** ${a.text}`);
    out.push("");
  }
  const liveThanks = thanks.filter((t) => !t.deletedAt);
  if (liveThanks.length) {
    out.push("## Unsent Thanks", "");
    for (const t of liveThanks) out.push(`- **${t.person}** (${t.status}${t.sentAt ? ` ${formatFull(t.sentAt.slice(0, 10))}` : ""}): ${t.reason}`);
    out.push("");
  }
  if (reflections.length) {
    out.push("## Weekly reflections", "");
    for (const r of [...reflections].sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1))) out.push(`### Week of ${formatFull(r.weekStart)}`, "", r.body, "");
  }
  const ai = (await db.aiOutputs.toArray()).filter((o) => !o.deletedAt).sort((a, b) => (a.id < b.id ? -1 : 1));
  const src = (ids: string[]) => (ids.length ? ` *(Sources: ${ids.map((id) => cardById(id)?.title ?? id).join(", ")})*` : "");
  const bearings = ai.filter((o) => o.kind === "bearing");
  if (bearings.length) {
    out.push("## Bearings", "");
    for (const b of bearings) out.push(`- **${b.id.replace("bearing-", "")}:** ${b.body}${src(b.cardIds)}`);
    out.push("");
  }
  for (const o of ai.filter((o) => o.kind === "season")) out.push(`## Season review: ${o.id.replace("season-", "Season ")}`, "", o.body + src(o.cardIds), "");
  const asks = ai.filter((o) => o.kind === "ask");
  if (asks.length) {
    out.push("## Ask Ballast", "");
    for (const a of asks) {
      out.push(`### ${a.createdAt.slice(0, 10)}`, "");
      for (const t of a.data?.turns ?? []) out.push(`**You:** ${t.q}`, "", t.answer, ...(t.question ? ["", `*${t.question}*`] : []), "");
    }
  }
  const saved = (await db.savedCards.toArray()).filter((c) => !c.deletedAt).map((c) => cardById(c.id)).filter((c) => !!c);
  if (saved.length) {
    out.push("## Saved Library cards", "");
    for (const c of saved) out.push(`### ${c!.title}`, "", c!.body, "", `*${c!.reflection_question}*`, "");
  }
  return out.join("\n");
}

export function download(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
