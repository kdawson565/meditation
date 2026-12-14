import { db, now } from "./db";
import { addDays, addMonths, parseDate, todayStr, uid } from "./dates";
import { emptyEnough } from "./store";
import type { Audit, Checkin, Entry, LedgerItem, Loop, Night, PracticeId, Reflection, Thank, Value } from "./types";
import { PRACTICES } from "./practices";

// Deterministic pseudo-random so the sample map looks the same each time.
function rng(seed: number) {
  // mulberry32
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (n: number) => Math.min(10, Math.max(1, Math.round(n)));

interface Sample {
  practice: PracticeId;
  fields: Record<string, string>;
  tags: string[];
  sail?: string;
  floor?: string;
}

const SAMPLES: Sample[] = [
  { practice: "advocate_reply", fields: { critic: "You always leave things to the last minute. Classic.", advocate: "You shipped the proposal on time while covering for two people. Next time, block Tuesday morning for it. That's a fix, not a flaw." }, tags: ["work"] },
  { practice: "evidence_file", fields: { claim: "…run a team this size", evidence: "1. Kept the crew together through the 2023 slump.\n2. Hired Elena and Marcus, both now leading.\n3. Turned around the Northside account when everyone wanted to drop it." }, tags: ["work", "craft"] },
  { practice: "past_self", fields: { then: "At 24, sharing a one-bedroom and counting grocery money", now: "A house with a door I can close, and a table big enough that nobody has to eat standing up. I used to picture this as a someday. Today it's just where I made coffee." }, tags: ["home", "money"], sail: "Finish the pricing proposal before noon", floor: "My kids are healthy and the house is warm" },
  { practice: "mental_subtraction", fields: { thing: "The conversation with Dana that got me my first real job", without: "I'd still be refreshing job boards at midnight, probably bitter, probably convinced nobody gives people like me a shot. Almost everything I'm proud of runs back through one coffee she didn't have to take." }, tags: ["people", "work", "luck"], sail: "Ship the onboarding rewrite", floor: "I have people who answer when I call" },
  { practice: "win_thank", fields: { win: "Closed the biggest account of my career", thanks: "Marcus took the call at 6am three weeks in a row to rehearse with me. Priya covered the outage so I could prep. The customer took a chance because someone vouched for us years ago. I'd have lost this alone." }, tags: ["work", "people"], sail: "Follow up with the new account", floor: "A team that shows up for me" },
  { practice: "grind", fields: { hard: "Rebuilding the team after three people quit in one month", future: "I'm learning how to lead when it's not fun. Two years from now I think I'll have a team that I chose on purpose, and a spine I didn't have before." }, tags: ["work"], sail: "Two interviews, then lift", floor: "I've survived harder months than this" },
  { practice: "past_self", fields: { then: "At 19, lying awake wondering if I'd ever be good at anything", now: "A craft I can do with my eyes half shut. People ask me how I did it. I forget how long it was impossible." }, tags: ["craft"], sail: "Two hours of deep work", floor: "I know what I'm good at" },
  { practice: "mental_subtraction", fields: { thing: "My knee surgery going well", without: "I'd be a version of myself who watches runs from the car. Slower, heavier, a little afraid of stairs. The morning jog I take for granted is a door that almost stayed shut." }, tags: ["health", "body"], sail: "Run, then plan the week", floor: "My body works today" },
  { practice: "win_thank", fields: { win: "Hit the quarterly number with two days to spare", thanks: "The ops team stayed late without being asked. My wife took the school run all week. And a competitor's mistake handed us two deals. Pure luck, plus people." }, tags: ["work", "family", "luck"], sail: "Plan next quarter's bets", floor: "Home is steady" },
  { practice: "grind", fields: { hard: "The bank wants more paperwork and I'm slammed", future: "I'll have a clean financial base I built myself. Boring now. Freedom later." }, tags: ["money"], sail: "Clear the inbox by ten", floor: "Rent is paid, food is in the house" },
  { practice: "past_self", fields: { then: "At 30, before I started the company, wanting a 'real' team", now: "A team of eleven who argue with me and make it better. I used to dream of one great hire. I have a bench." }, tags: ["work", "people"], sail: "Hold the offsite agenda", floor: "I am not carrying this alone" },
  { practice: "mental_subtraction", fields: { thing: "My dad teaching me to fix things", without: "I'd be calling someone for every leaky tap and every dead outlet. More than that, I wouldn't have the quiet confidence that most problems come apart if you look at them slowly." }, tags: ["family", "craft"], sail: "Fix the gate", floor: "I was taught well" },
  { practice: "win_thank", fields: { win: "Gave the talk I was dreading, and it went well", thanks: "Elena sat through three bad run-throughs. The audience was generous. My mentor told me years ago to say yes before I felt ready." }, tags: ["people", "work"], sail: "Write up the talk", floor: "People rooting for me" },
  { practice: "invisible_chain", fields: { thing: "My morning coffee", chain: "A farmer I'll never meet picked it. Someone drove it to a port, someone else ran the ship, a roaster in town got up at four. A barista I only know by her laugh made it. None of them know I exist, and my morning rests on all of them." }, tags: ["people"], sail: "Clear the backlog", floor: "I'm held up by more people than I can count" },
  { practice: "enough_line", fields: { area: "Time", past: "I wrote that enough time means one unscheduled morning a week. I've had three of the last four. I'm past the line on time, and still short on money: another few months of runway to go." }, tags: ["money"], sail: "Hold the budget review", floor: "I already have most of what I said I'd need" },
  { practice: "grind", fields: { hard: "Training for the half marathon at 5am", future: "I'm becoming someone who does hard things on schedule. That compounds into everything else." }, tags: ["health", "body"], sail: "Long run, then deep work", floor: "A body that wants to move" },
];

const ENOUGH = {
  money: "Six months of runway, no debt on the house, and I can say yes to a good opportunity without checking my balance first.",
  health: "I can run five miles and sleep seven hours most nights.",
  relationships: "Dinner with my family at least five nights a week, and three friends I could call at 2am.",
  time: "One unscheduled morning a week, and I'm home before the kids' bedtime.",
};

const SAMPLE_VALUES: { name: string; definition: string; evidence: string[] }[] = [
  { name: "Family", definition: "I'm home in body and in mind at dinner.", evidence: ["Phone in the drawer through dinner. Mia told me the whole plot of her book.", "Left at five for the recital and didn't check email once.", "Sat on the floor and built the Lego ship instead of half-watching."] },
  { name: "Craft", definition: "I take one piece of work further than it needs to go.", evidence: ["Rewrote the pricing page a third time. It's finally simple.", "Fixed the onboarding bug properly instead of patching it.", "Spent an extra hour on the deck so the story reads without me."] },
  { name: "Presence", definition: "When someone's talking, my phone stays down.", evidence: ["Walked with Priya and just listened. No advice.", "Ten minutes on the porch with coffee and nothing else.", "Noticed I was rehearsing my reply and stopped. Heard what Marcus actually meant."] },
  { name: "Integrity", definition: "What I say in the room matches what I do after.", evidence: ["Told the board the number was soft before they found out.", "Gave Elena the credit in the all-hands. It was hers.", "Said no to the deal that looked good and felt wrong."] },
  { name: "Growth", definition: "I try one thing I'm not yet good at.", evidence: ["Ran the finance review myself instead of handing it off.", "Asked for blunt feedback on the talk and took notes.", "Spent the commute on Spanish instead of the inbox."] },
];
// Value practices, mixed in once values arrive. Value fields hold the value's name.
const VALUE_SAMPLES: Sample[] = [
  { practice: "lived_value", fields: { who: "Priya", value: "Integrity", what: "She told the client our timeline was wrong before they asked. Cost us a week of awkwardness and bought us their trust." }, tags: ["people", "work"] },
  { practice: "values_conflict", fields: { a: "Growth", b: "Family", asks: "Growth wants the late nights on the launch. Family wants me home by six, phone off.", move: "Launch work moves to 6–8am. Home by six. One late night, Thursday, agreed with Jo in advance." }, tags: ["family", "work"] },
  { practice: "held_value", fields: { value: "Integrity", have: "Because I didn't fudge the numbers last spring, the board believes me now when I say we're fine. That's worth more than the round." }, tags: ["work"] },
  { practice: "win_thank", fields: { win: "Shipped the redesign on time", thanks: "Elena held the line on scope. My wife covered two bedtimes. The beta users wrote back with real notes.", value: "Craft" }, tags: ["work", "people"], sail: "Clean up the launch notes" },
  { practice: "easier_self", fields: { what: "A quiet hour before anyone was up, and having decided last night what the one thing was." }, tags: ["home"] },
  { practice: "values_not_outcomes", fields: { result: "Didn't get the partnership", value: "Craft", how: "The proposal was the best work we've done. I'd send the same one again. They chose a cheaper vendor, and that's theirs to choose." }, tags: ["work"] },
];

const TAG_VALUE: Record<string, string> = { family: "Family", home: "Family", work: "Craft", craft: "Craft", people: "Integrity", luck: "Presence", health: "Growth", body: "Growth", money: "Growth" };

const NIGHT_WINS = [
  "Shipped the pricing page", "Said no to the extra meeting", "Ran before work", "Cleared the inbox to zero",
  "Finished the hiring plan", "Called Mom back", "Fixed the onboarding bug", "Wrote 800 words", "Took a real lunch",
  "Gave Elena the feedback I'd been sitting on", "Got the kids to bed on time", "Closed the Northside renewal",
];
const NIGHT_CONNECTIONS = [
  "Mia read me her story at dinner, doing all the voices.", "Long walk with Priya after work. Mostly quiet.",
  "Dad called to ask about the knee. He remembered.", "Marcus and I laughed about the 6am rehearsals.",
  "Jo and I sat on the porch after the kids were down.", "Coffee with Dana. She asked good questions.",
];
const NIGHT_DRIFTS = [
  "Checked email at dinner.", "Snapped at Jo when I was tired.", "Said yes to a call I should have moved.",
  "Spent the afternoon reacting instead of building.", "Scrolled past midnight.",
];
const NIGHT_LOOPS: [string, string][] = [
  ["Reply to the bank about the paperwork", "Find last quarter's statements"], ["Feedback for Elena's draft", "Read it once, then three notes"],
  ["Book the dentist", "Call at 9"], ["Offsite agenda", "List the three decisions it must make"],
  ["Northside renewal terms", "Email Sam the two options"], ["Fix the gate latch", "Buy the bracket on the way home"],
  ["Plan Mia's birthday", "Ask Jo about Saturday"],
];

export async function loadSample(name = "Sam") {
  const today = todayStr();
  const rand = rng(42);
  const checkins: Checkin[] = [];
  const entries: Entry[] = [];
  const t0 = now();
  const values: Value[] = SAMPLE_VALUES.map((v, i) => ({ id: uid(), name: v.name, definition: v.definition, position: i, core: true, custom: false, createdAt: t0, updatedAt: t0, dirty: 0 }));
  const evidenceUsed = new Map<string, number>();

  // About four months, so the Tide calendar shows several months and a 90-day season can be reviewed.
  const DAYS = 120;
  let sampleIdx = 0;
  let valueIdx = 0;
  for (let i = DAYS; i >= 1; i--) {
    // a harder stretch around week eight, then a return: drift and coming back is the practice
    const rough = i <= 68 && i >= 58 ? 1 : 0;
    // skip some days: missing a day never matters
    if (rand() < (rough ? 0.45 : 0.2)) continue;
    const date = addDays(today, -i);
    const t = (DAYS - i) / DAYS; // 0 → 1, a slow drift toward Ballast
    const drive = clamp(7.6 + (rand() - 0.5) * 2.4 - t * 0.4 + (i % 9 === 0 ? -2.2 : 0) + rough * 0.6);
    // Values arrive about a third of the way in. On days a value was lived, Peace runs a little higher.
    const valuesOn = t > 0.3;
    const lived = valuesOn && rand() < 0.6;
    const peace = clamp(3.6 + t * 3.6 + (rand() - 0.5) * 2.6 + (i % 11 === 0 ? -1.8 : 0) + (lived ? 0.7 : 0) - rough * 1.6);
    // Voice drifts up over the sample and tends to travel with Peace
    // and a harder week for the inner critic about three weeks back, then a recovery
    const criticWeek = i <= 24 && i >= 18 ? 1 : 0;
    const voice = clamp(3.8 + t * 3.2 + (peace - 5) * 0.4 + (rand() - 0.5) * 2.2 - criticWeek * 3.2);
    const id = uid();
    const ts = new Date(`${date}T08:00:00`).toISOString();
    const afterBoost = rand() < 0.75 ? Math.round(rand() * 2) + (peace < 5 ? 1 : 0) : 0;
    const carried = valuesOn && (lived || rand() < 0.75) ? values[Math.floor(rand() * values.length)] : undefined;
    let evidence: string | undefined;
    if (lived && carried) {
      const pool = SAMPLE_VALUES.find((v) => v.name === carried.name)!.evidence;
      const n = evidenceUsed.get(carried.name) ?? 0;
      evidence = pool[n % pool.length];
      evidenceUsed.set(carried.name, n + 1);
    }
    checkins.push({ id, localDate: date, drive, peace, voice, peaceAfter: afterBoost ? clamp(peace + afterBoost) : undefined, driveAfter: afterBoost ? clamp(drive + (rand() < 0.2 ? -1 : 0)) : undefined, floorValueId: carried?.id, evidence, createdAt: ts, updatedAt: ts, dirty: 0 });

    const s = valuesOn && rand() < 0.3 ? VALUE_SAMPLES[valueIdx++ % VALUE_SAMPLES.length] : SAMPLES[sampleIdx++ % SAMPLES.length];
    const p = PRACTICES[s.practice];
    const bodyKey = p.fields.find((f) => f.isBody)!.key;
    const resurfaceOn = s.practice === "grind" ? addMonths(date, [3, 6, 12][sampleIdx % 3]) : undefined;
    entries.push({
      id: uid(), localDate: date, practice: s.practice, prompt: p.prompt, fields: s.fields, body: s.fields[bodyKey],
      tags: s.tags, sail: s.sail,
      // before values: the old free-text Floor. After: the Floor is a value on the day, and Sails name the value they serve.
      floor: valuesOn ? undefined : s.floor,
      sailValue: valuesOn && s.sail ? (rand() < 0.18 ? "unsure" : values.find((v) => v.name === (TAG_VALUE[s.tags[0]] ?? "Craft"))?.id) : undefined,
      sailResult: s.sail && i > 1 ? (rand() < 0.55 ? "filled" : rand() < 0.6 ? "partly" : "not") : undefined,
      checkinId: id, resurfaceOn, createdAt: ts, updatedAt: ts, dirty: 0,
    });
  }

  // Self-worth practices: promises (most kept, some changed course, yesterday's left for this morning),
  // Let it land, Name the critic, and a few others. These fill the evidence file.
  {
    const PROMISES: [number, string, "kept" | "changed" | undefined, string?][] = [
      [1, "Leave the laptop closed after dinner", undefined],
      [2, "Take a real lunch, away from the desk", "kept"],
      [3, "Walk before the first call", "kept", "Twenty minutes. The call went better."],
      [5, "Say no to the Thursday panel", "changed", "Said yes after all. It's for Dana's team."],
      [6, "Read for twenty minutes before bed", "kept"],
      [8, "Call my sister back", "kept"],
      [10, "Stop at three coffees", "changed"],
      [12, "Ship the draft as it is, not perfect", "kept", "Sent it at 4. Nobody noticed the rough edges."],
      [15, "No email before 8", "kept"],
      [19, "Ask for help on the model", "kept"],
      [22, "Gym at 6", "changed", "Slept instead. The right call."],
      [26, "Write the hard note to the board", "kept"],
      [33, "Leave by 6 for dinner", "kept"],
    ];
    const OTHERS: [number, PracticeId, Record<string, string>][] = [
      [4, "let_it_land", { words: "You made that room feel safe to disagree in.", who: "Priya, after the offsite" }],
      [11, "let_it_land", { words: "I've learned more from you this year than in my last three jobs.", who: "Sam, in our 1:1" }],
      [27, "let_it_land", { words: "Thank you for staying late with us. It mattered.", who: "The support team" }],
      [20, "advocate_reply", { critic: "You're going to get found out.", advocate: "You've shipped six launches with this team. The people you'd be found out by are the ones asking for your advice." }],
      [23, "advocate_reply", { critic: "Everyone else has this figured out.", advocate: "You've seen inside enough companies to know nobody has it figured out. You ask good questions, and you keep going." }],
      [17, "worth_not_won", { proud: "That I told the truth in the board meeting, even though it cost me a week of arguments." }],
      [9, "strengths", { strength: "Patience", where: "Talked a frustrated customer down without promising anything we couldn't do." }],
      [14, "standards", { standard: "Every number in the deck is one I'd defend", condition: "If the round doesn't close, I've failed", without: "I'll still check every number. I'm not the deck." }],
      [7, "why_it_matters", { value: "Craft", why: "Because doing a thing well is how I show respect for the people who use it.", time: "Rebuilding the old bike with Dad" }],
    ];
    for (const [ago, text, result, note] of PROMISES) {
      const date = addDays(today, -ago);
      const ts = new Date(`${date}T07:40:00`).toISOString();
      entries.push({ id: uid(), localDate: date, practice: "promise", prompt: PRACTICES.promise.prompt, fields: { promise: text }, body: text, tags: [], promiseResult: result, promiseNote: note, createdAt: ts, updatedAt: ts, dirty: 0 });
    }
    for (const [ago, practice, fields] of OTHERS) {
      const date = addDays(today, -ago);
      const ts = new Date(`${date}T08:10:00`).toISOString();
      const bodyKey = PRACTICES[practice].fields.find((f) => f.isBody)!.key;
      entries.push({ id: uid(), localDate: date, practice, prompt: PRACTICES[practice].prompt, fields, body: fields[bodyKey], tags: [], createdAt: ts, updatedAt: ts, dirty: 0 });
    }
  }

  // One entry from a year ago, so "On this day last year" has something to show.
  {
    const date = addDays(today, -365);
    // An entry with no check-in, so it doesn't start the first 90-day season a year back.
    const ts = new Date(`${date}T08:00:00`).toISOString();
    entries.push({
      id: uid(), localDate: date, practice: "past_self", prompt: PRACTICES.past_self.prompt,
      fields: { then: "At 26, wanting to feel like I belonged somewhere", now: "I have a few people who'd drop everything. I keep waiting to feel like I've arrived, and I keep forgetting that this is what arriving looks like." },
      body: "I have a few people who'd drop everything. I keep waiting to feel like I've arrived, and I keep forgetting that this is what arriving looks like.",
      tags: ["people"], createdAt: ts, updatedAt: ts, dirty: 0,
    });
  }

  // One check-back that is due today, to show resurfacing.
  {
    // no check-in for this old entry either, so seasons begin with the sample's real run of days
    const date = addMonths(today, -6);
    const ts = new Date(`${date}T08:00:00`).toISOString();
    entries.push({
      id: uid(), localDate: date, practice: "grind", prompt: PRACTICES.grind.prompt,
      fields: { hard: "Sleeping four hours a night while we launch", future: "I'll know I can carry a heavy season without losing myself in it. And I'll sleep like it's a luxury." },
      body: "I'll know I can carry a heavy season without losing myself in it. And I'll sleep like it's a luxury.",
      tags: ["work", "health"], resurfaceOn: today, createdAt: ts, updatedAt: ts, dirty: 0,
    });
  }

  const ts0 = now();
  const mk = <T,>(x: T) => x;
  const wantA = uid(), wantB = uid(), wantC = uid();
  const ledger: LedgerItem[] = [
    mk<LedgerItem>({ id: wantA, kind: "want", text: "Raise the Series A", createdAt: ts0, updatedAt: ts0, dirty: 0 }),
    mk<LedgerItem>({ id: wantB, kind: "want", text: "A house with a yard", arrivedOn: addDays(today, -31), createdAt: new Date(Date.now() - 90 * 86400000).toISOString(), updatedAt: ts0, dirty: 0 }),
    mk<LedgerItem>({ id: wantC, kind: "want", text: "Run a sub-two-hour half marathon", createdAt: ts0, updatedAt: ts0, dirty: 0 }),
    { id: uid(), kind: "asset", text: "A team of eleven who argue with me and make it better", wantId: wantA, createdAt: ts0, updatedAt: ts0, dirty: 0 },
    { id: uid(), kind: "asset", text: "Two years of runway already, which most founders never get", wantId: wantA, createdAt: ts0, updatedAt: ts0, dirty: 0 },
    { id: uid(), kind: "asset", text: "A body that can run five miles at all", wantId: wantC, createdAt: ts0, updatedAt: ts0, dirty: 0 },
    { id: uid(), kind: "asset", text: "Dinner with my family five nights a week", createdAt: ts0, updatedAt: ts0, dirty: 0 },
  ];
  const audits: Audit[] = [
    { id: uid(), wantId: wantB, days: 30, dueOn: addDays(today, -1), createdAt: ts0, updatedAt: ts0, dirty: 0 },
    { id: uid(), wantId: wantB, days: 90, dueOn: addDays(today, 59), createdAt: ts0, updatedAt: ts0, dirty: 0 },
  ];
  const thanks: Thank[] = [
    { id: uid(), person: "Dana", reason: "She took a coffee with a nobody and it turned into my first real job. I never told her what it changed.", status: "owed", createdAt: new Date(Date.now() - 20 * 86400000).toISOString(), updatedAt: ts0, dirty: 0 },
    { id: uid(), person: "Coach Alvarez", reason: "He told me at sixteen I was allowed to be serious about something. I've been serious ever since.", status: "owed", createdAt: new Date(Date.now() - 9 * 86400000).toISOString(), updatedAt: ts0, dirty: 0 },
    { id: uid(), person: "Marcus", reason: "The 6am rehearsal calls before the big account.", status: "sent", sentAt: new Date(Date.now() - 12 * 86400000).toISOString(), createdAt: new Date(Date.now() - 30 * 86400000).toISOString(), updatedAt: ts0, dirty: 0 },
  ];
  const reflections: Reflection[] = [
    { id: uid(), weekStart: addDays(today, -((parseDate(today).getDay() + 6) % 7) - 14), source: "local", createdAt: ts0, updatedAt: ts0, dirty: 0,
      body: "Peace was highest on the days you wrote about people (Dana, Marcus, the team) and lowest on days you wrote about the quarterly number, even though Drive was about the same either way. Mental Subtraction came with the biggest lift at close. A week is a small sample, so take it as a hint. For next week: try Invisible Chain once, and keep it about a person you'll never meet." },
  ];

  // Evenings: about half the days in the last two months, two evening-only days, and last night's shutdown list.
  const nrand = rng(7);
  const nights: Night[] = [];
  const loops: Loop[] = [];
  const checkedIn = new Set(checkins.map((c) => c.localDate));
  for (let i = 60; i >= 1; i--) {
    const date = addDays(today, -i);
    const eveningOnly = i === 9 || i === 23;
    // yesterday always has an evening, so the morning shows a shutdown list to carry
    if (i !== 1 && !eveningOnly && (!checkedIn.has(date) || nrand() < 0.45)) continue;
    const ts = new Date(`${date}T21:30:00`).toISOString();
    const pick = <T,>(xs: T[]) => xs[Math.floor(nrand() * xs.length)];
    nights.push({
      id: `night-${date}`, localDate: date,
      wins: [pick(NIGHT_WINS), pick(NIGHT_WINS), nrand() < 0.6 ? pick(NIGHT_WINS) : ""],
      connection: nrand() < 0.8 ? pick(NIGHT_CONNECTIONS) : "",
      drift: nrand() < 0.4 ? pick(NIGHT_DRIFTS) : "",
      closedAt: ts, createdAt: ts, updatedAt: ts, dirty: 0,
    });
    const nLoops = i === 1 ? 3 : nrand() < 0.5 ? Math.floor(nrand() * 3) : 0;
    const pool = [...NIGHT_LOOPS];
    for (let k = 0; k < nLoops; k++) {
      const [text, firstMove] = pool.splice(Math.floor(nrand() * pool.length), 1)[0];
      loops.push({ id: uid(), localDate: date, text, firstMove: i === 1 || nrand() < 0.6 ? firstMove : undefined, doneOn: i > 1 && nrand() < 0.5 ? addDays(date, 1) : undefined, position: k, createdAt: ts, updatedAt: ts, dirty: 0 });
    }
  }

  await db.transaction("rw", [db.profile, db.checkins, db.entries, db.resurfaced, db.ledger, db.audits, db.thanks, db.reflections, db.values, db.nights, db.loops, db.quoteViews], async () => {
    await db.quoteViews.clear();
    await db.nights.clear(); await db.nights.bulkPut(nights);
    await db.loops.clear(); await db.loops.bulkPut(loops);
    await db.values.clear(); await db.values.bulkPut(values);
    await db.ledger.clear(); await db.audits.clear(); await db.thanks.clear(); await db.reflections.clear();
    await db.ledger.bulkPut(ledger); await db.audits.bulkPut(audits); await db.thanks.bulkPut(thanks); await db.reflections.bulkPut(reflections);
    await db.checkins.clear();
    await db.entries.clear();
    await db.resurfaced.clear();
    await db.checkins.bulkPut(checkins);
    await db.entries.bulkPut(entries);
    const existing = await db.profile.get("me");
    await db.profile.put({
      id: "me", name: existing?.name || name, ritualTime: existing?.ritualTime || "07:30",
      enough: existing && Object.values(existing.enough).some(Boolean) ? existing.enough : { ...emptyEnough, ...ENOUGH },
      countedDays: false, notify: false, aiConsent: false, lenses: existing?.lenses?.length ? existing.lenses : ["watts", "marcus"], theme: existing?.theme ?? "system", timezone: existing?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      createdAt: existing?.createdAt ?? now(), updatedAt: now(), dirty: 1,
    });
  });
  void now;
}
