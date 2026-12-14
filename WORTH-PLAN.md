# "Your worth isn't on the scoreboard": review and plan

Not built yet. Nothing in the app has changed.

## 1. How it works today

**The Voice dial.**
- It's the third dial on Today (1 = critic, 10 = advocate). It's stored on each check-in.
- It's shown on the logged card and in the day sheet.
- The weekly reflection receives it, and the practice-pick AI receives it.
- It isn't charted anywhere. The Drive and Peace chart (`components/GrowthPeace.tsx`, on Map → Growth and on Tide) has two lines only.

**The self-talk practices** (`lib/practices.ts`). Each is a prompt plus fields; one field is the "body" that gets searched and sent to the AI.
- **Advocate's reply:** the critic's words, then the advocate's answer.
- **Use your name:** third-person self-coaching.
- **Evidence file:** "the critic says I can't…" plus three times you did. It's an ordinary entry, so there's no running file to reopen; past ones are only findable in the Archive.
- **Treat yourself like a friend:** a setback, then what you'd tell a friend.

**The practice selector** (`lib/selection.ts`) is rule-based and readable. Its order is:
1. a Sail that didn't land
2. practices due by date (drift check, Enough Line, Counted Days)
3. **Voice ≤ 4 already has a branch:** it rotates the four self-talk practices, least recently used first
4. quadrant preferences

Two problems with the Voice branch:
- **Its reasons comment on the score:** "Your inner voice has been hard on you," "Low Voice today." That's exactly what your spec rules out.
- **Due practices win over it,** so a low-Voice day in the first week of a month gets the drift check.

**Values** are up to 5 core values from a 30-word deck, each with your own definition. Today's value is chosen on the morning card. "Where did I live it?" fills the check-in's evidence line.

**The Library** is 10 DRAFT Markdown cards. A checker blocks the build on any rule break. "Browse by theme" is the four quadrants. Retrieval scores value, quadrant, practice and query words.

**The quote bank** requires 3 to 5 linked entries for every lesson, or the build stops. So every new practice needs quote links.

**AI** (off by default). Bearing, Weekly reflection, Ask Ballast, Season review and Practice pick.
- The shared rules already ban flattery, therapy language and diagnosis.
- The weekly reflection sends each entry's body field only. For Advocate's reply that's the advocate's answer: **the critic's words are never sent today.**

**Safety.**
- A local check (`lib/safety.ts`) looks for crisis language in what you just wrote. It's on Today, the Night screen and the reflection.
- If it matches, a calm support note shows with 988.
- It isn't remembered. Nothing stops the next practice that day from being another critic-facing one.

## 2. Plan: build on what's there

### Voice as the anchor
- **Selector:**
  - When Voice is 4 or lower, the self-worth group comes first, ahead of due practices. The only exception is a Sail that didn't land, which gets **Why it matters**: the spec's "after a setback" case.
  - The group is: Name the critic, Evidence file, Use your name, Treat yourself like a friend, and the new six. It rotates least-recently-used.
  - The reasons are rewritten to describe the practice, never the score. For example: "This one sorts what's true from what's loud."
- **Chart:** Voice becomes a third line on the Drive and Peace chart (same 1–10 scale, so one axis), on Tide and on Map → Growth. It gets its own color, checked for color-blind safety in light and dark, and a direct label.
- **Practice-pick AI:** its rules get the same "never mention the score" line.

### The seven practices
All use the existing practice format. Four of them reach the Night screen or the Evidence file.

| Practice | Fields | Notes |
|---|---|---|
| **Worth, not won** | Something you're proud of that has nothing to do with a result | |
| **Why it matters** | Choose a core value · why it matters to you · a time you lived it | Needs values (hidden without them). Offered after a setback or a Voice ≤ 4 day. The "why" line cites values-affirmation research, as other practices cite theirs. |
| **A promise to yourself** | One small, specific promise for today | Morning. Checked in the evening (below). |
| **Name the critic** | What the critic said · what your best advocate says back | Advocate's answer is the body. The critic's line is never sent to the AI. See decision 2. |
| **Standards, not conditions** | Where you're holding a high standard · where worth got made conditional on it · the standard, without the condition | Third field keeps the ambition. |
| **Let it land** | The praise or thanks, word for word if you can · who said it · one breath | A 1-breath pause (the existing breath gate) before saving. |
| **Strengths on duty** | Which strength showed up today, even in something small | |

### The promise, morning to evening
- The promise is an entry with a new result field, like the Sail's.
- **On the Night screen:** "This morning's promise", with two buttons, **Kept** and **Changed course**, plus an optional "Why, if you like" line.
- **If the evening is skipped,** the next morning asks once, then it drops off, like the Sail.
- **There is no third state.** Not marking it is just not marking it.
- New columns `promise_result` and `promise_note` on entries (migration `0013`).

### The Evidence file becomes a place
- A new `/evidence` page titled "Your evidence file". It collects everything below, newest first, from your own entries. Nothing new is stored.
  - Evidence file entries
  - kept promises
  - Let it land entries
  - Name the critic replies (the advocate's side only)
  - Worth, not won entries
- **Reached from:**
  - Tide (Progress)
  - Today, as a quiet "Your evidence file" link on a Voice ≤ 4 day, with no mention of why it's there
  - the You page

### Progress
- Tide shows **"Promises kept this month: 9"**. Kept only, with no totals, ratios or percentages.
- The monthly Tide Report gets the same one line.

### Library
- Six DRAFT cards for you to rewrite. Titles: "The ship isn't its last voyage", "Kept promises are the foundation", "High standards, unconditional worth", "The critic isn't the narrator", "Let it land", "Strength in small rooms". Each is tagged with values (Integrity, Kindness, Resilience, Discipline, Humility, Gratitude…).
- **New optional card field** `themes: [worth]`. Cards are tagged "worth" instead of a separate "Voice dial" tag; the theme is what Voice ≤ 4 days use.
- **Library browse by theme** gets a fifth section, **Worth**: "Your worth isn't on the scoreboard." with the line "A ship's worth isn't its last voyage. It's how it's built."
- **Retrieval:** worth cards get +2 when Voice is ≤ 4, so the Bearing and Library's "For today" lean there.
- **Quote bank:** each new practice is linked to 3–5 entries already in the bank. No new quotes. Examples: Buffett's inner scorecard, Marcus "be such", Twain "always do right", Epictetus on opinions.

### AI (only with AI on)
- **Weekly reflection receives:** Voice by day (already sent), the number of promises kept this week, and the advocate's side of Name the critic.
- **New rule:** "Point to their own evidence, never praise them. Never use labels like self-esteem, insecure or imposter."
- **New code check:** an answer containing those labels (self-esteem, insecure, imposter, low confidence and similar) is dropped and the on-device version shown, the same way thinker names are handled now.
- **Name the critic's critic line** is never sent by any feature, so it can't be quoted back.

### Safety
- **When the support note shows, it's remembered for the day.** Until the 4am rollover:
  - the selector skips the critic-facing practices: Name the critic, Advocate's reply, Evidence file, Standards, Treat yourself like a friend
  - the Night screen hides "Where did I drift?"
  - the Evidence file link still shows
- **The check covers every field of the new practices,** including the critic line.
- **No questionnaire or score** anywhere. Voice stays a single dial.

### Copy
- "Your worth isn't on the scoreboard." heads the Evidence file page and the Library's Worth theme. "A ship's worth isn't its last voyage. It's how it's built." sits under it.
- Practice copy describes the practice, never an outcome. Nothing says it improves or fixes anything.

### Privacy
- New entries are ordinary entries: on the device first, synced, in both exports, deleted with your data.
- The promise result rides on the entry. No analytics anywhere.

### Seed data
- About 6 weeks of promises (some kept, some changed course) and a few Let it land and Name the critic entries.
- A Voice dip and a recovery, so the third line shows a shape.

## 3. Where I'd push back

1. **The current Voice reasons already break your rule.** "Low Voice today" is shown to people now. I'd fix it as part of this either way.
2. **Name the critic duplicates Advocate's reply.** Same two fields, same move. Two near-identical options in "Choose another" (which grows to 30) blur both. I'd fold them: Name the critic replaces Advocate's reply in the picker, with your wording. Old Advocate's reply entries keep showing everywhere. That makes it 6 new practices plus 1 renamed. The alternative is keeping both, with Advocate's reply about "recently" and Name the critic about "today".
3. **"The harshest thing your inner critic said today"** invites people to dig for the worst line on a day they're already low. I'd ask for "the line that stuck with you today." It's still the critic, without the dig.
4. **The support line.** Your spec quotes a shorter line, but Ballast already shows a longer one in four places: "Ballast isn't a therapist… In the US you can call or text 988." I'd keep the existing one so it's consistent.
5. **The promise as a practice.** It's only set on days the selector picks it, or when you choose it, so "Promises kept this month" will be small. If you want it every day it should be an optional line on the morning card, but that lengthens the morning past the "under 3 minutes" you set for the rituals. I'd keep it a practice, and add it to the Voice ≤ 4 rotation.
6. **"Why it matters" cites research.** I'd keep the citation to one honest line in the practice's "why", as the other practices do, and make no claim about what it does for you.

## 4. Decisions (my recommendation first)

1. **Promise:** a practice, or an optional line every morning.
2. **Name the critic:** replaces Advocate's reply, or both stay.
3. **Name the critic wording:** "the line that stuck with you today", or "the harshest thing".
4. **Support line:** keep the existing wording, or use the line in your spec.
