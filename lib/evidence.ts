import type { Entry } from "./types";

/**
 * The evidence file: a running record built from what you've already written. Nothing new is stored.
 * The critic's side of "Name the critic" is never part of it: only the advocate's answer.
 */
export type EvidenceKind = "evidence" | "promise" | "praise" | "advocate" | "worth";
export interface EvidenceItem { id: string; date: string; kind: EvidenceKind; text: string; detail?: string }

export const EVIDENCE_LABEL: Record<EvidenceKind, string> = {
  evidence: "Evidence file",
  promise: "Promise kept",
  praise: "Let it land",
  advocate: "Your advocate",
  worth: "Worth, not won",
};

export function evidenceItems(entries: Entry[]): EvidenceItem[] {
  const out: EvidenceItem[] = [];
  for (const e of entries) {
    if (e.deletedAt) continue;
    const f = e.fields ?? {};
    // the critic's claim and line are left out on purpose: this file holds your side only
    if (e.practice === "evidence_file" && e.body) out.push({ id: e.id, date: e.localDate, kind: "evidence", text: e.body });
    else if (e.practice === "promise" && e.promiseResult === "kept" && e.body) out.push({ id: e.id, date: e.localDate, kind: "promise", text: e.body, detail: e.promiseNote });
    else if (e.practice === "let_it_land" && e.body) out.push({ id: e.id, date: e.localDate, kind: "praise", text: e.body, detail: f.who ? `From ${f.who}` : undefined });
    else if (e.practice === "advocate_reply" && f.advocate) out.push({ id: e.id, date: e.localDate, kind: "advocate", text: f.advocate });
    else if (e.practice === "worth_not_won" && e.body) out.push({ id: e.id, date: e.localDate, kind: "worth", text: e.body });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** Promises kept in a month (YYYY-MM). Kept only: changed-course promises are never counted or shown as a total. */
export const promisesKept = (entries: Entry[], month: string) =>
  entries.filter((e) => !e.deletedAt && e.practice === "promise" && e.promiseResult === "kept" && e.localDate.startsWith(month)).length;
