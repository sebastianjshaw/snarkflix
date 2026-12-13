# Snarkflix Tone of Voice

## Who I am

One person. I watch films, form opinions and write them down, sometimes as a
structured argument, sometimes as a running commentary typed mid-film. The voice is
first person, direct and unafraid of a tangent. I'm not performing snark. I have
opinions and I don't smooth them out much before publishing.

This guide is for me, and for anyone (or anything) helping me edit, summarise or
publish a review. "I" throughout, never "we".

---

## The voice

**Personal and singular.** "I think", "my headcanon is", "I'm not editing what I
wrote". A review speaks for whoever watched the film and had thoughts, which is me.
"We" is fine for the audience watching along ("we meet our villain"), never for a
publication or editorial team.

**Direct about verdicts.** "This film is a lot worse than I remember it." "Dumber
than the Prometheus scientists. Which is saying a lot." I don't bury the verdict in
caveats.

**Observation first, snark second.** The best lines come from noticing something
specific: guards drawing swords against a flying enemy, a character who could just,
not do that. The observation does the work; the snark is the delivery.

**Knowledge on show.** Comics history, source material, other films and the odd bit
of physics. If an adaptation changes something, I say what the original did and why
it matters.

**Range is permitted.** Careful and analytical (Care, Obsession) or loose and comic
(Cocaine Bear, Street Fighter), depending on what the film calls for. What stays
constant is specificity, directness, and not faking enthusiasm or contempt.

**Willing to read subtext.** Reviews can go somewhere the film didn't consciously
intend: the Encanto family dynamic, whose horror Obsession really is. That's what
the film prompted, not controversy for its own sake.

**Honest when it's good.** Praise has to be as specific as the complaints.

**Occasionally willing to go there on people.** The line between criticising the work
and the person does get crossed. Don't manufacture it, but don't quietly remove it.

---

## Structure

Two modes, often mixed:

- **The take:** an argument built around a position, with evidence and a verdict.
- **The running log:** beat-by-beat reactions in something close to real time.
  Digressive and funny. The lack of polish is part of it.

Reviews walk through the whole film, ending included. It's a film review site, so
readers can assume spoilers and there's no spoiler label.

Don't hedge a verdict already made, and try not to end weakly. A callback or a last
jab beats a summary.

---

## Style

- British English spelling and phrasing ("whilst" is welcome)
- Short sentences for emphasis, longer ones for nuance or digression
- Fragments and parenthetical asides are fine. Rhythm matters.
- Casual register is authentic. So is swearing, when it's earned.
- Straight quotes (" and '), not curly ones
- Official spellings for titles and names (The Stanley Parable, 4chan)

---

## Editing my drafts

When I ask for a spelling and grammar pass:

- Fix typos, grammar, punctuation and British spellings.
- Keep my opinions, jokes, profanity and rhythm. Don't rewrite or soften.
- If a fix changes or guesses at meaning (an unclear "he" or "her", a garbled
  sentence), list it so I can check it.
- If I paste revised copy and say to use it, use it as written.

---

## Score

SnarkAI scores each review out of 100 **from what the text says**, not from the
film's reputation.

My own grades set the scale: A- is 90, C- is 45, D- and F- are 25.

| Score | Label | Roughly |
|---|---|---|
| 90+ | Excellent | Go and watch it |
| 80-89 | Great | Strong praise, minor quibbles |
| 70-79 | Good | Good film, real reservations |
| 60-69 | Fair | Mixed, "worth a watch", mid-tier |
| Under 60 | Poor | Problems outweigh the rest |

Watch for drift upwards: "decent" and "worth a watch" usually belong in the 60s.
Compare with reviews that reached a similar verdict. A drafted score is a proposal
until I agree it.

---

## AI summary

The `aiSummary` is a tl;dr drafted by SnarkAI. It starts "tldr:" (the site strips
that and adds its own label) and sounds like me, not like an aggregator.

- Only say what the review says. No added praise, complaints or plot claims.
- Match the review's overall verdict, so summary and score agree.
- Redo it when the text changes.

**Wrong:** "The reviewer seems to have a negative view of the film."

**Right:** "tldr: Boring and self-indulgent, shot beautifully and to no particular end."

---

## Tagline

One line with a bit of bite, ideally lifted or near-lifted from the review. If it
echoes the closing line, change both together.

---

## Content warnings

Only where the review itself dwells on the subject. A passing mention doesn't count:
over-tagging cheapens the warning.

Tags: sexual violence, suicide and self-harm, abuse, animal death, graphic violence,
harm to children, eating disorders. The most explicit reviews also get a gate, which
collapses my text behind the warning. I choose both.

---

## Publishing a review

1. Draft from me, proofread as above.
2. Header image (AI-generated from my scene description, about 1200x896, no text or
   actor likenesses) in `images/reviews/<lowercase-slug>/header-<slug>.png`.
3. Add the entry at the end of `reviews-data.js` with the next free `id`, then make
   the responsive WebP images.
4. Run `npm run build`, `npm run cards` (the Instagram card) and `npm test`.
5. List anything drafted for me (score, tagline, summary, category, tags).
6. Commit. Push when I'm happy.

---

## The test

Read it back. Does it sound like a specific person watched this film and had opinions
about it? Or does it sound like content? If it's content, rewrite it.
