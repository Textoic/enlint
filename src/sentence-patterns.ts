import { tellMessages } from "./rules/no-bad-sentence-structures.js";
import type { TellKind } from "./tells.js";

export type RulePattern = {
  key: string;
  name: string;
  description: string;
  example: { text: string; suggestion?: string };
};

type PatternText = Omit<RulePattern, "key" | "description">;

type ListedTell = "beat-comparison" | "matters-claim";

type PatternKey = Exclude<TellKind, ListedTell> | typeof NOT_JUST_BUT;

const NOT_JUST_BUT = "not-just-but";

const patternTexts: Record<PatternKey, PatternText> = {
  [NOT_JUST_BUT]: {
    name: "Not just X but Y",
    example: {
      text: "It is not just a tool, but a way of life.",
      suggestion: "It is a tool and a way of life.",
    },
  },
  "noun-fragment": {
    name: "Tagline fragment",
    example: {
      text: "The open-source pieces every product shares.",
      suggestion: "Every product shares these open-source pieces.",
    },
  },
  teaser: {
    name: "Teaser",
    example: {
      text: "There's one more effect, and it's the one I like best.",
    },
  },
  announcement: {
    name: "Announcement",
    example: { text: "Here's the whole job, and it fits in an afternoon:" },
  },
  "which-tail": {
    name: "Commenting tail",
    example: {
      text: "Prices doubled, which is the bit a page buries in a chart.",
      suggestion: "Prices doubled.",
    },
  },
  "precise-figure": {
    name: "Spurious precision",
    example: {
      text: "That is 3.869 times 1.967, near 7.61.",
      suggestion: "That is about 7.6.",
    },
  },

  "can-cannot": {
    name: "Can, then can't",
    example: {
      text: "The amount can be fixed later. The start date can't.",
      suggestion: "Only the amount can be fixed later.",
    },
  },
  equation: {
    name: "X is Y",
    example: {
      text: "A puzzle you did not ask for is just an interruption.",
      suggestion: "Random puzzles interrupt the reader.",
    },
  },
  "comma-and": {
    name: "Clause hung on “, and”",
    example: {
      text: "They looked, the picture did not answer, and a staff member called that a failure.",
    },
  },
  "split-contrast": {
    name: "Deny, then assert",
    example: {
      text: "It doesn't challenge anything. It just costs money.",
      suggestion: "It costs money.",
    },
  },
  "reasoned-echo": {
    name: "Circular reason",
    example: {
      text: "You felt nothing because there was nothing there to feel.",
    },
  },
  "staccato-run": {
    name: "Run of clipped sentences",
    example: { text: "I looked at the blue. It was blue. I walked away." },
  },
  "parallel-pair": {
    name: "Slogan pair",
    example: {
      text: "A painter learns paint. A sculptor learns stone.",
      suggestion: "Painters and sculptors each learn a material.",
    },
  },
  "verdict-closer": {
    name: "Verdict closer",
    example: {
      text: "You pick a number. You save it every month. You wait thirty years. That's the whole game.",
    },
  },
  "hindsight-closer": {
    name: "“To begin with” sting",
    example: {
      text: "There was no rule she could have broken, because she never had one to begin with.",
      suggestion: "She had no rules to break.",
    },
  },
  "past-cleft": {
    name: "Reveal frame",
    example: {
      text: "The boring word is the one most people used.",
      suggestion: "Most people used the boring word.",
    },
  },
  "vague-actor": {
    name: "Unnamed somebody",
    example: {
      text: "Somebody decided the old rules were fine.",
      suggestion: "The board decided the old rules were fine.",
    },
  },
  "named-feeling": {
    name: "Named feeling",
    example: { text: "A wave of relief washed over her." },
  },
  "answered-question": {
    name: "Self-answered question",
    example: {
      text: "The result? Chaos.",
      suggestion: "Nobody planned for the outage, so the launch failed.",
    },
  },
  "staged-example": {
    name: "Staged example",
    example: { text: "Consider the humble spreadsheet." },
  },
  "repeated-opener": {
    name: "Repeated opener",
    example: {
      text: "Ask it for a plan and wait. Ask it for a list of names. Ask it for a joke about cats.",
    },
  },
  triad: {
    name: "Rule of three",
    example: {
      text: "The pitch was clear, concise, and compelling.",
      suggestion: "The pitch was clear.",
    },
  },
};

const NOT_JUST_BUT_MESSAGE =
  "“Not just X but Y” builds up a contrast the content does not need. Say both halves plainly: “X and Y”.";

const descriptionOf = (key: PatternKey) =>
  key === NOT_JUST_BUT ? NOT_JUST_BUT_MESSAGE : tellMessages[key];

export const sentencePatterns: RulePattern[] = (
  Object.keys(patternTexts) as PatternKey[]
).map((key) => ({
  key,
  description: descriptionOf(key),
  ...patternTexts[key],
}));
