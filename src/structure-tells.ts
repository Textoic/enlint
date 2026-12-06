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
  "which-tail": ErrorId.NO_WHICH_TAILS,
  "precise-figure": ErrorId.NO_PRECISE_FIGURES,
  "can-cannot": ErrorId.NO_CAN_CANNOT,
  "parallel-pair": ErrorId.NO_PARALLEL_PAIRS,
  "hindsight-closer": ErrorId.NO_HINDSIGHT_CLOSERS,
  "answered-question": ErrorId.NO_ANSWERED_QUESTIONS,
  "staged-example": ErrorId.NO_STAGED_EXAMPLES,
  "repeated-opener": ErrorId.NO_REPEATED_OPENERS,
  triad: ErrorId.NO_TRIADS,
};

export const tellMessages: Record<TellKind, string> = {
  teaser: `This announces an idea and praises it before giving it: "There's one more effect, and it's the one I like best." Delete the announcement and state the idea.`,
  "which-tail": `Ending a sentence with a pattern like "[..] which is the X that does Y". It's often cleaner to put this information on its own sentence.`,
  "precise-figure": `Round the figure and leave the arithmetic out: "3.869 times 1.967, near 7.61" becomes "~7.6".`,
  "beat-comparison": `"Beats" turns a comparison into a contest: "the year beats the amount". Say which is larger and by how much: "ten more years add more than twice the amount".`,
  "parallel-pair": `Two consecutive sentences with the same structure: "A painter learns paint. A sculptor learns stone."`,
  "hindsight-closer": `The sentence ends on "to begin with" or "in the first place": "There was no rule she could have broken, because she never had one to begin with" to emulate a gotcha moment.`,
  "can-cannot": `This sets a "can" against a "can't" for effect, usually without adding information: "The amount can be fixed later. The start date can't." Say the point once: "Only the amount can be fixed later."`,
  "answered-question": `Asking a question to answer it immediately for effect: "The result? Chaos."`,
  "staged-example": `This stages an example with an order to the reader: "Consider the humble spreadsheet." Give the example as a plain statement: "Spreadsheets show the problem well."`,
  "repeated-opener": `Three or more sentences in a row open with the same words: "Ask it for a plan. Ask it for a list. Ask it for a joke." The repeated frame reads as a drumbeat. Merge them, or start each one differently, eg "Ask it for anything: a plan, a list or a joke.`,
  triad: `Three describing words in a row, as in "clear, concise, and compelling", is the rule of three on autopilot. Keep only the most relevant one.`,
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
