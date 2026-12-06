# No Unmarked Relatives

Some sentences are only a noun with a relative clause hung on it, and no main
verb:

> The open-source pieces every product shares.
>
> Or a first name he'd never hear anyone use.

"every product shares" describes "pieces", and nothing marks where the clause
starts. The clause has a subject and a verb, but the noun never gets a verb of
its own, so the reader waits for one that never comes. It reads like a
tagline. The rule reports the noun and its clause. It offers no automatic fix:
adding "that" would still leave a fragment. Give the noun a verb ("Every
product shares these open-source pieces"), or attach the phrase to a full
sentence.

A relative clause inside a full sentence is ordinary English, and the rule
leaves it alone:

> Ironically, that was precisely the feeling she had tried to erase from the
> human heart.

Until 2026-12-06 the rule reported those too. The owner found it noisy, so it
now reports fragments only. The tagline pattern that `no-bad-sentence-structures`
used to report ("The open-source pieces every product shares.") is this rule
now.

## What is reported

An unmarked relative clause (see below) whose noun has no verb above it in the
parse: the noun is the root of the sentence, or hangs only on words that are
not verbs, such as a leading "Or". The noun must be a common noun, not a
pronoun or a quantifier ("Some I found interesting" is an object set in front
of its clause).

An unmarked relative clause is a verb that hangs on a noun in front of it, with
a subject of its own between the two, and that subject's phrase starting
directly after the noun. The clause must be one a relative clause can be:

- It has a gap for the noun. The last verb of the clause has no object after
  it ("letters he wrote", "a name he'd never hear anyone use"), or the clause
  holds a preposition with no object ("a floor somebody made a mess on").
- Or the noun is one that takes any clause: "way", "time", "reason",
  "moment", "day", "year", "place".

The span runs from the noun to the last word of the clause.

## What decides it

The rule trusts artisan's parse to say whether the sentence has a main verb.
Three parse fixes made on 2026-12-06 matter here:

- "Or a first name he'd never hear anyone use" used to have "use" as its root,
  so the noun looked like the subject of a full sentence. artisan now hangs a
  bare infinitive on a perception or causative verb ("hear anyone use",
  "watched the giant devour").
- "Last year we moved" used to have "year" as its root. artisan now reads a
  time phrase with no article as a fronted adverbial.
- "For weeks they had to kill…" and "but in time they would learn…" used to
  hang the clause on the time noun. artisan now reads a pronoun clause after a
  fronted preposition as the main clause.

## What it gets wrong

- A fragment with a marked relative is not this rule's business: "The same
  rules where you already write." is not reported.
- Under the rules alone, without artisan's trained model, artisan hangs the
  verb of "Some I found interesting" on "Some". The pronoun and quantifier
  check keeps that quiet. It is a guard for a parse error, not a fix.

## Default

Off for human writing, `info` under AI editing. Fragments like these are a
habit of model-written prose; in a person's own writing they are often a
deliberate style.
