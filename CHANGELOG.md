# Changelog

## Your worth isn't on the scoreboard (2026-12-14)

- **Six new practices**, all marked as self-worth practices:
  - **Worth, not won:** something you're proud of that has nothing to do with a result.
  - **Why it matters:** pick one of your values and write why it's yours.
  - **A promise to yourself:** set in the morning, marked at night.
  - **Standards, not conditions:** keep the bar, drop the condition.
  - **Let it land:** write down praise you received, then one breath with it on screen.
  - **Strengths on duty:** one strength that showed up today.
- **Name the critic** replaces Advocate's reply. It keeps the same id, so old entries still show. You write the critic's line word for word, then answer it as your advocate. The critic's line is never sent to the AI.
- **Promises:**
  - Tonight's screen shows "This morning's promise" with **Kept** or **Changed course** and an optional why. There are no failure states.
  - If you didn't mark it, Today asks once the next morning ("Yesterday's promise"), then it drops off.
  - New columns `promise_result` and `promise_note` (migration `0013`).
- **Low Voice (4 or under):**
  - The picker offers self-worth practices, least recently used first. It never comments on the score.
  - After a Sail that didn't land, it offers Why it matters.
  - Worth cards get +2 in Library and Bearing retrieval.
  - Today shows a quiet link to your evidence file.
- **Your evidence file** (`/evidence`):
  - A running record, newest first, of Evidence file entries, kept promises, Let it land, Worth not won, and the advocate's side of Name the critic.
  - It never shows the critic's side or changed-course promises.
  - Linked from Tide, the You page, and Today on a low-Voice day.
- **Promises kept this month:** a count, kept only, on Tide and the Tide Report. No ratios, totals of changed promises, or percentages.
- **Voice on the chart:** the trend chart on Tide and Map is now Drive, Peace and Voice. Voice is a new indigo `--chart-voice`, checked for color-blind separation in light and dark. Labels sit next to the lines, and the table view has a Voice column.
- **Library:**
  - New optional `themes: [worth]` field, checked by the build.
  - A Worth section in By theme, headed "Your worth isn't on the scoreboard."
  - Six DRAFT worth cards.
- **Quote bank:** each new practice is linked to 4 or 5 existing entries. No new quotes.
- **AI:**
  - New rule: point to the person's own evidence, never praise, never use labels.
  - A code check drops any Bearing, reflection, Ask or season answer that uses a label (self-esteem, insecure, imposter, low confidence, perfectionist…) and falls back to the on-device version.
  - The weekly reflection gets the number of promises kept that week.
  - The practice-picking AI is told never to mention the Voice score.
- **Safety:**
  - When the support note shows (on Today or tonight), the day is marked as a support day.
  - For the rest of that day, practices that face the inner critic (Name the critic, Evidence file, Talk to yourself like a friend, Standards not conditions) aren't offered, and tonight's "Where did I drift?" is hidden.
  - The support-day mark stays on this device and doesn't sync.
- **Privacy:** promises and the new practices are ordinary entries: stored on your device first, synced, in both exports, and deleted with your data. No analytics.
- **Sample data:** a harder Voice week about three weeks back and its recovery; 13 promises (most kept, some changed, yesterday's left unmarked); Let it land, Name the critic, Worth not won, Strengths, Standards and Why it matters entries.
- Service worker is now `ballast-v6`, and `/evidence` works offline.

## Quote bank (2026-12-02)

- **A real quote bank** in `content/quotes/quotes.json`: 58 entries from 13 thinkers, now including Mark Twain and Warren Buffett.
  - **Exact quotes** (16) are shown in quotation marks with the author.
  - **Ideas** (42) are Ballast's paraphrases. They're never shown in quotation marks and read "After Warren Buffett".
  - Tap either to see the source ("Mark Twain, Following the Equator, 1897").
- **Each lesson draws from 3 to 5 linked entries,** chosen by today's value, then today's quadrant, then favorite thinkers.
- **No repeats:** you never see the same entry twice within 21 days, across every lesson. If the whole bank has been seen in that time it relaxes to 14 days, and it never errors.
- **Reopening keeps the same entry:** the app shows the same one for the day, and it isn't counted twice.
- **One a day per practice,** on the practice screen. The second idea on the close screen is gone.
- **What you've seen** is stored in a new `quoteViews` table. It syncs, is in the JSON export, and is deleted with your data (migration `0012`).
- **The build checks every rule** (`npm run library`), and any break stops it:
  - no quotation marks inside an idea
  - exact quotes from living or recent authors only if you add them yourself
  - nothing on the Twain misattribution list, even reworded
  - values must come from the values deck
  - 3 to 5 entries per lesson
  - every entry has a source
- **The Bearing** may point to one entry by id, chosen from 3 the server offers. The app shows the line from the bank; the AI never writes or repeats it. Lines seen in the last 21 days aren't offered.
- **Old thinker ideas:** 36 of the 49 carried over as ideas marked `verified: false` for you to confirm. 12 were dropped as duplicates or near-quotes, and one more is now worded as an idea. The thinker list in Settings and onboarding comes from the bank, so Twain and Buffett can be favorites.
- **Copy:** onboarding, Settings and the AI explainer no longer promise "never a quotation." See [QUOTES-REVIEW.md](QUOTES-REVIEW.md).

## Morning and Night rituals (2026-11-25)

### Morning: the existing check-in, extended
- **Today's value:** chips for your core values, or five starter words if you haven't chosen any (Present, Generous, Steady, Brave, Patient), plus **Other…** for a word that's just for today. A word for the day is stored on the check-in (`dayValue`).
- **One thing that matters today:** the Sail, relabeled. It's still one line, still checked the next morning ("Yesterday's one thing"). The old free-text Floor field for people without values is gone; today's value covers it.
- **From last night:** last night's shutdown list, each item with its first move, at the top of Today. Check items off; anything left stays with last night and doesn't carry further.

### Night (new, opens at 6pm until the 4am rollover)
- `/today/night`, reached from an **Evening** card on Today. It's one screen, everything optional, and it saves as you go:
  - **Shutdown list:** open loops, each with an optional first move tomorrow.
  - **Three wins.**
  - **One connection.**
  - **Values reflection:** this morning's value. "Where did I live it?" fills the existing evidence line, so it still feeds the calendar rings, the values panel and the AI. "Where did I drift?" is new.
- It replaces the old 5pm evening line. The morning no longer asks about yesterday's value if last night's evening was closed.

### History and consistency
- **Days practiced:** a morning *or* an evening counts, once per day, on Today, Tide and the Tide Report. Still never a streak.
- **Tide** gets a **Calendar / Days** toggle. Days is a scrolling list of every day, newest first. Evening-only days show a small open circle on the calendar. The day sheet shows the evening.

### Data
- New tables `nights` (one per date, id `night-YYYY-MM-DD`) and `loops`, plus `checkins.day_value`, in migration `0011_morning_night.sql`. All of it syncs, is included in both exports, and is deleted with your data.
- Night entries are not sent to the AI.
- Sample data adds evenings for about half of the last two months, two evening-only days, and last night's shutdown list.

## Unreleased: redesign, Tide calendar, Library, grounded AI (2026-11-06)

Built in five phases. Nothing here is deployed yet; migrations `0009` and `0010` must be applied when it ships.

### Design system and shell (Phase 1)
- New type: Newsreader for headlines, values and card titles; Inter for UI. Bundled by `next/font`, so it works offline.
- Dark mode matched to the spec (surface `#13213A`, muted `#A3A9B3`, sea green `#8FBDB3`). Light mode already matched.
- New tokens: `--sea-dot` (sea green deep enough for a dot on paper), quadrant colors, and print colors.
- Type scale reset to 34 / 26 / 21 / 18 serif and 16 / 15 / 13 sans.
- The **horizon line**: a thin brass line with one tick, used on Today (the tick follows the time of day), as the Tide's tide line, and as the Map's Drive axis.
- Shared pieces: `card`, `card-quiet`, `chip`, `eyebrow`, a bottom `Sheet`, `Segmented` tabs.
- **Four tabs:** Today · Tide · Map · Library. Values, Reflection, Archive, What moves you, Ledger, Thanks and Settings moved behind a **You** icon, top right. `/more` redirects to `/you`.
- **Today** is one calm card: the value you carry today with your definition, the three dials, the practice they suggest, and Begin. You choose the value up front, so the Sail step no longer asks for it. The logged view is a summary card, with the Sail and the evening line below it.
- The tide rises gently at the end of the ritual.
- Sample data is now about 120 days, with a rough stretch and a return.

### Tide calendar and Progress (Phase 2)
- Month calendar with swipe and arrows. Dot color *and* shape show each day's quadrant; a brass ring marks a day you noted living a value. Unpracticed days are plain, never marked missed.
- Tap a day: a sheet with its dials, quadrant, value carried and evidence line, Sail and result, entries, and a link to the archive.
- Days practiced shown as a number, never a streak. A values panel shows each value's moment count and most recent moment in your own words. Drive and Peace by week.
- **Seasons:** every 90 days from your first check-in, a plain-language data review plus three of your own lines. Seasons with no check-ins aren't listed.
- **Monthly Tide Report** (`/tide/report?m=YYYY-MM`): the month's map path, the calendar, average dials, Sails filled and values lived, on one printed page. Your own words appear only if you tick the box.
- Sample data no longer creates two lone old check-ins, which had pushed the first season a year back.

### Library (Phase 3)
- Principle cards as Markdown in `content/library/`, with a checker that blocks the build on any rule break (`npm run library`).
- 10 DRAFT placeholder cards, to show the format.
- Library tab: For today, browse by value (yours first, the rest behind "More values"), by theme, and Saved.
- Card page: values, the kind of day it helps, the body, a question to carry, "Start the practice", Save, and an influences line saying the ideas are in Ballast's own words, with no quotation and no endorsement.
- Saved cards sync (migration `0009`), are included in both exports, and are deleted with your data.
- Retrieval in `lib/library.ts`: simple tag scoring, shared by the Library and the AI.

### Grounded AI (Phase 4)
- Consent: AI is off until you turn it on, after a screen listing exactly what each feature sends (Settings and onboarding).
- **Bearing:** two sentences a day tying your value to one card, with the card as a tappable source.
- **Weekly reflection:** rebuilt on 1–2 cards with sources and one suggested practice. It no longer sends Lens ideas.
- **Ask Ballast:** a bounded conversation of 5 questions, 3 a day, with one card, one question and one practice per answer, and a calm close.
- **Season review:** about 300 words from your own evidence lines when a season ends.
- Grounding enforced in code:
  - the server picks the cards;
  - cards go to the model without thinker names;
  - answers naming a thinker are dropped;
  - only card ids the model was given are shown;
  - distress skips the model and shows the 988 line;
  - refusals fall back to the on-device version.
- Switched from raw `fetch` to the official Anthropic SDK (`@anthropic-ai/sdk` 1.6) with structured JSON output via `zod`. Model stays `claude-sonnet-5-5`.
- Prompt caching on the rules and the conversation so far.
- Durable daily caps in Supabase `ai_usage` (migration `0010`).
- AI outputs sync, export and delete like everything else (migration `0010`).
- Thank-you drafts: no longer pad short notes with invented details or add a note to you.

### Docs (Phase 5)
- README rewritten for the current app, plus this changelog, [COPY-REVIEW.md](COPY-REVIEW.md), and WIRING updated for migrations `0009`–`0010`.

## Earlier

- **2026-11-06** Values, Phases 1–3: "Grow without losing your peace", value practices, Win → Thank → Value, the reflection with value patterns (`7213045`, `33812a5`, `8f196e8`).
- Brand: Level line logo, app icons, favicon, wordmark (`176661f`).
- Voice, the third pillar: inner critic to inner advocate (`ed66817`).
