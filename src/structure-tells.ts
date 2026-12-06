import tells, { type Tell, type TellKind } from "./tells.js";
import {
  ErrorId,
  type LintError,
  type ParsedToken,
  type Rule,
} from "./types/index.js";

export type ReportedTell = Exclude<TellKind, "beat-comparison">;

export const tellRuleIds: Record<ReportedTell, ErrorId> = {
  teaser: ErrorId.NO_TEASERS,
  announcement: ErrorId.NO_ANNOUNCEMENTS,
  "which-tail": ErrorId.NO_WHICH_TAILS,
  "precise-figure": ErrorId.NO_PRECISE_FIGURES,
  "can-cannot": ErrorId.NO_CAN_CANNOT,
  "split-contrast": ErrorId.NO_SPLIT_CONTRASTS,
  "reasoned-echo": ErrorId.NO_REASONED_ECHOES,
  "staccato-run": ErrorId.NO_STACCATO_RUNS,
  "parallel-pair": ErrorId.NO_PARALLEL_PAIRS,
  "verdict-closer": ErrorId.NO_VERDICT_CLOSERS,
  "hindsight-closer": ErrorId.NO_HINDSIGHT_CLOSERS,
  "past-cleft": ErrorId.NO_PAST_CLEFTS,
  "vague-actor": ErrorId.NO_VAGUE_ACTORS,
  "named-feeling": ErrorId.NO_NAMED_FEELINGS,
  "answered-question": ErrorId.NO_ANSWERED_QUESTIONS,
  "staged-example": ErrorId.NO_STAGED_EXAMPLES,
  "repeated-opener": ErrorId.NO_REPEATED_OPENERS,
  triad: ErrorId.NO_TRIADS,
};

export const tellMessages: Record<TellKind, string> = {
  teaser: `This announces an idea and praises it before giving it: "There's one more effect, and it's the one I like best." Delete the announcement and state the idea.`,
  announcement: `"Here's X:" announces what comes next instead of saying it. Open with the thing itself.`,
  "which-tail": `This tail comments on the sentence it hangs from: ", which is the bit a page buries in a chart". End the sentence before it, and say the comment in a sentence of its own if it is worth keeping.`,
  "precise-figure": `Round the figure and leave the arithmetic out: "3.869 times 1.967, near 7.61" becomes "~7.6".`,
  "beat-comparison": `"Beats" turns a comparison into a contest: "the year beats the amount". Say which is larger and by how much: "ten more years add more than twice the amount".`,
  "split-contrast": `These two sentences deny one thing and then assert another: "It doesn't challenge anything. It just costs money." It is "not X, it is Y" with a full stop in the middle. Say only what the thing does: "It costs money."`,
  "reasoned-echo": `This sentence proves its claim with its own words: "You felt nothing because there was nothing there to feel." The reason repeats the claim and only sounds like an argument. Say the claim once, bluntly, or give a reason that brings something new.`,
  "staccato-run": `Three or more clipped sentences in a row: "I looked at the blue. It was blue. I walked away." Join two of them, or say the whole thing in one ordinary sentence.`,
  "parallel-pair": `These two short sentences are built on one mould with the same verb: "A painter learns paint. A sculptor learns stone." The pair reads as a slogan. Keep one example, or put both in one plain sentence: "Painters and sculptors each learn a material."`,
  "verdict-closer": `The paragraph ends on a short verdict: "That's the whole game." A line like that sums up what the paragraph already said and is there to be quoted. Cut it, or end on the last thing that carries a fact.`,
  "hindsight-closer": `The sentence ends on "to begin with" or "in the first place": "There was no rule she could have broken, because she never had one to begin with." The tag turns the point into a sting that cancels the premise. Drop the tag and state the point plainly: "She had no rules to break."`,
  "past-cleft": `This puts the point in "X is the one that..." or "X was what...": "The boring word is the one most people used." The frame withholds the point to deliver it as a reveal. Give the sentence its own verb: "Most people used the boring word."`,
  "can-cannot": `This sets a "can" against a "can't" for effect: "The amount can be fixed later. The start date can't." Say the point once: "Only the amount can be fixed later."`,
  "vague-actor": `"Somebody" and "someone" stand in for a person the writer did not name: "Somebody decided the old rules were fine." Name who did it, or say what is known about them: "The board decided the old rules were fine."`,
  "named-feeling": `This names a feeling instead of showing it: "A wave of relief washed over her." Show what the person does or notices, or cut the line if the scene already shows it.`,
  "answered-question": `This asks a question only to answer it at once: "The result? Chaos." Say what happened: "Nobody planned for the outage, so the launch failed."`,
  "staged-example": `This stages an example with an order to the reader: "Consider the humble spreadsheet." Give the example as a plain statement: "Spreadsheets show the problem well."`,
  "repeated-opener": `Three or more sentences in a row open with the same words: "Ask it for a plan. Ask it for a list. Ask it for a joke." The repeated frame reads as a drumbeat. Merge them, or start each one differently.`,
  triad: `Three describing words in a row, as in "clear, concise, and compelling", is the rule of three on autopilot. Keep the one that says the most.`,
};

const found = new WeakMap<ParsedToken[][], Tell[]>();

const tellsOf = (sentences: ParsedToken[][]) => {
  const cached = found.get(sentences);
  if (cached != null) {
    return cached;
  }

  const all = tells(sentences);
  found.set(sentences, all);
  return all;
};

const errorsOfKind = (
  sentences: ParsedToken[][],
  kind: TellKind,
  id: ErrorId,
): LintError[] =>
  tellsOf(sentences)
    .filter((tell) => tell.kind === kind)
    .map(({ start, end }) => ({ start, end, message: tellMessages[kind], id }));

export const tellRules: [ErrorId, Rule][] = (
  Object.entries(tellRuleIds) as [ReportedTell, ErrorId][]
).map(([kind, id]) => [id, (sentences) => errorsOfKind(sentences, kind, id)]);

export const beatComparisons: Rule = (sentences) =>
  errorsOfKind(sentences, "beat-comparison", ErrorId.NO_BAD_WORDS).map(
    (error) => ({ ...error, case: "beat (comparison)" }),
  );
