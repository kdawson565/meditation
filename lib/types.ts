export type PracticeId = "past_self" | "mental_subtraction" | "win_thank" | "grind" | "invisible_chain" | "counted_days" | "enough_line" | "play" | "control" | "one_move" | "future_pull" | "whose_hunger" | "short_day" | "advocate_reply" | "use_name" | "evidence_file" | "self_friend" | "lived_value" | "easier_self" | "held_value" | "values_conflict" | "drift_check" | "values_not_outcomes" | "worth_not_won" | "why_it_matters" | "promise" | "standards" | "let_it_land" | "strengths";

export type SailResult = "filled" | "partly" | "not";
/** A promise to yourself, marked in the evening. There is no third state: unmarked is just unmarked. */
export type PromiseResult = "kept" | "changed";

export interface EnoughLine {
  money: string;
  health: string;
  relationships: string;
  time: string;
}

export interface Profile {
  id: "me";
  name: string;
  ritualTime: string; // "HH:MM"
  enough: EnoughLine;
  countedDays: boolean;
  notify: boolean;
  aiConsent: boolean;
  theme: "system" | "light" | "dark";
  timezone: string;
  lenses?: string[];
  /** the existing-user invitation to set values was dismissed ("Not now") */
  valuesInviteDismissed?: boolean;
  createdAt: string;
  updatedAt: string;
  dirty: 0 | 1;
}

export interface Checkin {
  id: string;
  localDate: string; // YYYY-MM-DD, day rolls over at 4am
  drive: number;
  peace: number;
  /** 1 = inner critic, 10 = inner advocate. Missing on check-ins from before Voice existed. */
  voice?: number;
  peaceAfter?: number;
  driveAfter?: number;
  /** the value carried today (the Floor, when values are set) */
  floorValueId?: string;
  /** one line: a moment today the value was lived. Optional; a blank day is never "missed". */
  evidence?: string;
  /** today's value when it isn't one of your core values: a starter word (Steady) or one typed just for today */
  dayValue?: string;
  createdAt: string;
  updatedAt: string;
  dirty: 0 | 1;
}

/** A value the person has chosen. Values are never hard-deleted: dropping one sets core=false so old days still show its name. */
export interface Value {
  id: string;
  name: string;
  /** in their own words: "On a good day, this looks like…" */
  definition: string;
  position: number;
  core: boolean;
  custom: boolean;
  createdAt: string;
  updatedAt: string;
  dirty: 0 | 1;
}

export interface Entry {
  id: string;
  localDate: string;
  practice: PracticeId;
  prompt: string; // snapshot of the prompt shown
  fields: Record<string, string>; // practice-specific answers
  body: string; // the main reflective text, used for search + display
  tags: string[];
  sail?: string;
  floor?: string;
  /** answered at the next check-in: did yesterday's Sail fill? */
  sailResult?: SailResult;
  /** on a missed Sail: what their advocate would say */
  sailAdvocate?: string;
  /** which value the Sail serves: a value id, or "unsure" */
  sailValue?: string;
  /** "A promise to yourself": marked that evening (or asked once the next morning) */
  promiseResult?: PromiseResult;
  /** optional line on why, either way */
  promiseNote?: string;
  checkinId?: string;
  resurfaceOn?: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  dirty: 0 | 1;
}

export interface Resurfaced {
  entryId: string;
  shownOn: string;
}

export interface LedgerItem {
  id: string;
  kind: "want" | "asset";
  text: string;
  wantId?: string; // an asset may counterweight a specific want; a want can have many assets
  arrivedOn?: string; // want: the day it was reached ("I got it")
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  dirty: 0 | 1;
}

/** Arrival Audit: after a want is reached, check back at 30 and 90 days: how long did the glow last? */
export interface Audit {
  id: string;
  wantId: string;
  days: 30 | 90;
  dueOn: string;
  glow?: number; // 1-10
  note?: string;
  answeredAt?: string;
  createdAt: string;
  updatedAt: string;
  dirty: 0 | 1;
}

export interface Thank {
  id: string;
  person: string;
  reason: string;
  status: "owed" | "sent";
  draft?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  dirty: 0 | 1;
}

/** The evening: one per date. Id is "night-YYYY-MM-DD" so two devices write the same row. */
export interface Night {
  id: string;
  localDate: string;
  /** three short wins; blanks allowed */
  wins: string[];
  /** a moment with someone to remember */
  connection: string;
  /** values reflection: where I drifted. ("Where did I live it?" is the check-in's evidence line.) */
  drift: string;
  /** set when "Close the day" was pressed */
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
  dirty: 0 | 1;
}

/** A quote-bank entry shown on a day, for a practice. Id is "qv-YYYY-MM-DD-practice", so reopening shows the same one and two devices agree. */
export interface QuoteView {
  id: string;
  localDate: string;
  quoteId: string;
  /** the lesson it was shown with, or "bearing" when the AI pointed to it */
  practiceId: PracticeId | "bearing";
  createdAt: string;
  updatedAt: string;
  dirty: 0 | 1;
}

/** An open loop from the shutdown list. Shown the next morning only, then it quietly drops off. */
export interface Loop {
  id: string;
  /** the night it was written */
  localDate: string;
  text: string;
  firstMove?: string;
  /** the day it was checked off */
  doneOn?: string;
  position: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  dirty: 0 | 1;
}

/** A Library card the person saved. Keyed by the card's id. Unsaving sets deletedAt so the change syncs. */
export interface SavedCard {
  id: string;
  savedAt: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  dirty: 0 | 1;
}

/** Something the AI wrote: a day's Bearing, an Ask Ballast session, or a season review. */
export interface AiOutput {
  id: string; // "bearing-YYYY-MM-DD" | "season-N" | "ask-<uuid>"
  kind: "bearing" | "ask" | "season";
  body: string;
  /** Library cards it drew on, shown as sources */
  cardIds: string[];
  /** Ask Ballast: the turns */
  data?: { turns?: AskTurn[]; /** Bearing: a quote-bank entry the AI pointed to, by id */ quoteId?: string };
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  dirty: 0 | 1;
}

export interface AskTurn {
  q: string;
  answer: string;
  cardId?: string;
  question?: string;
  practiceId?: PracticeId;
  closing?: boolean;
  /** the support note was shown instead of an answer */
  support?: boolean;
}

export interface Reflection {
  id: string;
  weekStart: string; // the Monday the week begins
  body: string;
  source: "ai" | "local";
  /** Library cards the AI drew on */
  cardIds?: string[];
  /** one practice suggested for next week */
  practiceId?: PracticeId;
  createdAt: string;
  updatedAt: string;
  dirty: 0 | 1;
}
