"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";

/** undefined = still loading, null = none */
export function useProfile() {
  return useLiveQuery(async () => (await db.profile.get("me")) ?? null, []);
}
export function useCheckins() {
  return useLiveQuery(() => db.checkins.orderBy("localDate").toArray(), []);
}
export function useEntries() {
  return useLiveQuery(async () => (await db.entries.orderBy("localDate").toArray()).filter((e) => !e.deletedAt), []);
}
export function useSavedCards() {
  return useLiveQuery(async () => (await db.savedCards.toArray()).filter((s) => !s.deletedAt).sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1)), []);
}
export function useAiOutput(id: string | null) {
  return useLiveQuery(async () => (id ? ((await db.aiOutputs.get(id)) ?? null) : null), [id]);
}
export function useAiOutputs(kind: "bearing" | "ask" | "season") {
  return useLiveQuery(async () => (await db.aiOutputs.where("kind").equals(kind).toArray()).filter((o) => !o.deletedAt).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)), [kind]);
}
export function useNights() {
  return useLiveQuery(() => db.nights.orderBy("localDate").toArray(), []);
}
/** Loops written on a given night, in order, without deleted ones. */
export function useLoops(localDate: string) {
  return useLiveQuery(async () => (await db.loops.where("localDate").equals(localDate).toArray()).filter((l) => !l.deletedAt).sort((a, b) => a.position - b.position), [localDate]);
}
export function useValues() {
  return useLiveQuery(() => db.values.orderBy("position").toArray(), []);
}
/** The support note showed today (kept on this device only). */
export function useSupportDay(localDate: string) {
  return useLiveQuery(async () => !!(await db.meta.get(`support-${localDate}`)), [localDate]);
}
/** The promise made on a date, if any. */
export function usePromise(localDate: string) {
  return useLiveQuery(async () => (await db.entries.where("localDate").equals(localDate).toArray()).find((e) => e.practice === "promise" && !e.deletedAt) ?? null, [localDate]);
}
