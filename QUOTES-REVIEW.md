# Quote bank: what to confirm

The bank is `content/quotes/quotes.json`: 58 entries (16 exact quotes, 42 ideas). `npm run library` checks every rule before each build.

## How to confirm or add an entry

- **Confirm:** check the line against its source, then change `"verified": false` to `"verified": true`. That's the only change needed. You can also fix the `source` while you're there.
- **Add an exact quote by a living or recent author** (Buffett, Frankl, Watts, Thich Nhat Hanh, Naval): use `"kind": "quote"`, `"verified": true` and `"added_by": "owner"`, with its source. Without those, the build refuses it.
- **Remove:** delete the entry. A lesson with fewer than 3 linked entries stops the build, and the error names the lesson.

## Entries with `verified: false` (37)

These are the 36 paraphrases I carried over from the old thinker ideas, plus your #13. They are shown to people today. An unconfirmed entry's source sheet adds "Not yet checked against the source."

| id | Author | Source as I listed it | Text |
|---|---|---|---|
| buffett-integrity | Warren Buffett | Talks on hiring, widely reported (to confirm) | Integrity comes first. Intelligence and energy without it can do more harm than good. |
| watts-final-chord | Alan Watts | Recorded lectures (1960s) | Nobody plays music to reach the final chord… |
| watts-stepping-stone | Alan Watts | The Wisdom of Insecurity, 1951 | We keep treating the present as a stepping stone… |
| watts-security | Alan Watts | The Wisdom of Insecurity, 1951 | Gripping at security tends to make us feel less secure… |
| watts-work-play | Alan Watts | Recorded lectures (1960s) | Work can become play when it's done for the doing… |
| watts-wave | Alan Watts | The Book, 1966 | You're something the whole of it is doing, the way a wave… |
| marcus-notebook | Marcus Aurelius | Meditations (throughout) | He wrote his notebook to himself, addressing himself as you… |
| marcus-leave-life | Marcus Aurelius | Meditations II.11 | He imagined he might leave life right now… |
| marcus-obstacle | Marcus Aurelius | Meditations V.20 | What stands in the way of the work can become the work… |
| marcus-many-hands | Marcus Aurelius | Meditations II.1 | Nothing is made by one pair of hands… |
| marcus-gratitude-list | Marcus Aurelius | Meditations, Book I | His Meditations opens with a list of people he owed… |
| seneca-fair-judge | Seneca | On Anger III.36 | Reviewing each day at night like a fair judge… |
| seneca-imagination | Seneca | Moral Letters, Letter 13 | We suffer more often in imagination than in reality… |
| seneca-gratitude-debt | Seneca | On Benefits, Book II | Gratitude as the first payment on a debt… |
| epictetus-two-lists | Epictetus | Enchiridion 1 | Some things are up to us… |
| epictetus-dice | Epictetus | Discourses II.5 | Life like a game of dice or ball… |
| epictetus-on-loan | Epictetus | Enchiridion 11 | Treat what you love as on loan… |
| thich-crying-child | Thich Nhat Hanh | Peace Is Every Step, 1991 | Hold a painful feeling the way you'd hold a crying child… |
| thich-paper | Thich Nhat Hanh | The Heart of Understanding, 1988 | Look deeply at a sheet of paper… |
| thich-present | Thich Nhat Hanh | Peace Is Every Step, 1991 | The present moment is the only place life can be touched… |
| thich-dishes | Thich Nhat Hanh | The Miracle of Mindfulness, 1975 | Wash the dishes to wash the dishes… |
| thich-toothache | Thich Nhat Hanh | Peace Is Every Step, 1991 | The absence of a toothache is a kind of happiness… |
| laozi-water | Lao Tzu | Tao Te Ching, ch. 78 | Water is the softest thing, yet it wears down stone… |
| laozi-bowl | Lao Tzu | Tao Te Ching, ch. 11 | A bowl is useful because of the space inside it… |
| laozi-step-back | Lao Tzu | Tao Te Ching, ch. 9 | When the work is done, step back… |
| zhuangzi-cook-ding | Zhuangzi | Zhuangzi, ch. 3 | Cook Ding carved an ox… |
| zhuangzi-tree | Zhuangzi | Zhuangzi, ch. 4 | A gnarled tree survives because no carpenter wants it… |
| zhuangzi-butterfly | Zhuangzi | Zhuangzi, ch. 2 | He dreamed he was a butterfly… |
| epicurus-friendship | Epicurus | Principal Doctrines 27 | Friendship was the greatest… |
| epicurus-memory | Epicurus | Letter to Idomeneus (Diogenes Laertius X.22) | The memory of old conversations still filled him with joy… |
| epicurus-desires | Epicurus | Letter to Menoeceus | The desires that matter most are easy to meet… |
| thoreau-deliberately | Henry David Thoreau | Walden, 1854 | He went to the woods to live deliberately… |
| frankl-why | Viktor Frankl | Man's Search for Meaning, 1946 | Holding onto a reason to keep going… |
| frankl-three-ways | Viktor Frankl | Man's Search for Meaning, 1946 | Meaning arrives in three ways… |
| frankl-ensue | Viktor Frankl | Man's Search for Meaning, 1984 preface | Success and happiness can't be chased directly… |
| frankl-attitude | Viktor Frankl | Man's Search for Meaning, 1946 | We keep one freedom: choosing our attitude… |
| naval-long-games | Naval Ravikant | The Almanack of Naval Ravikant, 2020 | Play long-term games with long-term people… |

The sources on the 36 carried-over entries are my best attribution, not checked against the texts. The two Watts entries marked "recorded lectures" are the weakest: I couldn't name a specific talk.

**Dropped from the old set:** 12 entries.
- 6 repeated an idea in your bank: Epicurus, Thoreau's cost, Seneca's "craves more", Lao Tzu's "enough", and two versions of Epictetus's "judgment, not the event".
- 4 were close to someone's exact words while labelled as a paraphrase: Lao Tzu's "thousand miles", Seneca's "life is long enough", Thoreau's "rich in proportion", Naval's "desire is a contract".
- The other 2 were a second version of Seneca's nightly review and Naval's "peace is happiness at rest".

## Five sample lessons and their pools

A ✓ marks a verified entry. The rest are waiting for you to confirm.

| Lesson | Pool |
|---|---|
| **Past-Self Wishlist** | Marcus VII.27 (quote ✓) · Seneca, craves more (quote ✓) · Buffett, price and value (idea ✓) · Epicurus, once hoped for (idea ✓) · Thich Nhat Hanh, toothache (idea) |
| **Mental Subtraction** | Marcus VII.27 (quote ✓) · Seneca, nothing is ours but time (quote ✓) · Epicurus, once hoped for (idea ✓) |
| **Advocate's reply** | Epictetus, opinions about things (quote ✓) · Buffett, inner scorecard (idea ✓) · Marcus, notebook to himself (idea) · Seneca, fair judge (idea) |
| **Whose hunger is this?** | Twain, the crank (quote ✓) · Buffett, price and value (idea ✓) · Buffett, inner scorecard (idea ✓) · Seneca, craves more (quote ✓) · Frankl, success ensues (idea) |
| **Grateful for the Grind** | Twain, courage (quote ✓) · Twain, the crank (quote ✓) · Buffett, love (idea ✓) · Lao Tzu, satisfied with his lot (quote ✓) · Watts, final chord (idea) |

When a lesson's own pool has all been seen in the last 21 days, the next pick comes from the rest of the bank: first entries matching today's value or quadrant, then any entry. The gap drops to 14 days only once the whole bank has been seen inside 21 days. With 58 entries and one quote per lesson a day, that doesn't happen in normal use.

## Copy changes for the thinkers promise

**In the app (done):**
- **Onboarding:** "Ballast weaves these thinkers into your practice: their exact words where the source is checked, in quotation marks, and otherwise their ideas in Ballast's words, marked as ideas."
- **Settings, "Your thinkers":** "All 13 are woven into your practice. Exact words are in quotation marks with their source; everything else is marked as an idea, in Ballast's words."
- **The AI explainer:** adds "Now and then it may point to a line from Ballast's quote bank; the line is shown from the bank, never written by the AI."
- **Library cards:** unchanged. They're still in Ballast's own words, so "Nothing is a quotation" on the card page stays true.

**Marketing site (not edited):** I didn't find a thinkers line on iamballast.com's Home, About, Ritual or Practices pages. If it's on a page or draft I didn't see, replace "always in Ballast's own words" with:

> Ballast draws on thinkers from Marcus Aurelius to Mark Twain: their exact words where we've checked the source, in quotation marks, and otherwise their ideas in Ballast's words, marked as ideas.
