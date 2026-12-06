import { notJustButMessage } from "./rules/no-not-just-but.js";
import {
  tellMessages,
  tellRuleIds,
  type ReportedTell,
} from "./structure-tells.js";
import { ErrorId } from "./types/index.js";

export type RuleExample = { text: string; suggestion?: string };

export type RuleText = {
  name: string;
  summary: string;
  description: string;
  examples: RuleExample[];
};

type TellText = Omit<RuleText, "description">;

const tellTexts: Record<ReportedTell, TellText> = {
  teaser: {
    name: "Teasers",
    summary: "Announcing an idea and praising it before giving it.",
    examples: [
      { text: "There's one more effect, and it's the one I like best." },
    ],
  },
  "which-tail": {
    name: "Commenting tails",
    summary: "A “, which…” tail that comments on its own sentence.",
    examples: [
      {
        text: "Prices doubled, which is the bit a page buries in a chart.",
        suggestion: "Prices doubled.",
      },
    ],
  },
  "precise-figure": {
    name: "Spurious precision",
    summary: "Figures given to more digits than the point needs.",
    examples: [
      {
        text: "That is 3.869 times 1.967, near 7.61.",
        suggestion: "That is about 7.6.",
      },
    ],
  },
  "can-cannot": {
    name: "Can, then can't",
    summary: "A “can” set against a “can't” for effect.",
    examples: [
      {
        text: "The amount can be fixed later. The start date can't.",
        suggestion: "Only the amount can be fixed later.",
      },
    ],
  },
  "parallel-pair": {
    name: "Slogan pairs",
    summary: "Two short sentences built on one mould.",
    examples: [
      {
        text: "A painter learns paint. A sculptor learns stone.",
        suggestion: "Painters and sculptors each learn a material.",
      },
    ],
  },
  "hindsight-closer": {
    name: "“To begin with” stings",
    summary: "A sentence that ends on “to begin with” or “in the first place”.",
    examples: [
      {
        text: "There was no rule she could have broken, because she never had one to begin with.",
        suggestion: "She had no rules to break.",
      },
    ],
  },
  "answered-question": {
    name: "Self-answered questions",
    summary: "A question asked only to be answered at once.",
    examples: [
      {
        text: "The result? Chaos.",
        suggestion: "Nobody planned for the outage, so the launch failed.",
      },
    ],
  },
  "staged-example": {
    name: "Staged examples",
    summary: "An example staged as an order to the reader.",
    examples: [{ text: "Consider the humble spreadsheet." }],
  },
  "repeated-opener": {
    name: "Repeated openers",
    summary: "Three or more sentences in a row that open the same way.",
    examples: [
      {
        text: "Ask it for a plan and wait. Ask it for a list of names. Ask it for a joke about cats.",
      },
    ],
  },
  triad: {
    name: "Rule of three",
    summary: "Three describing words in a row.",
    examples: [
      {
        text: "The pitch was clear, concise, and compelling.",
        suggestion: "The pitch was clear.",
      },
    ],
  },
};

const notJustBut: RuleText = {
  name: "Not just X but Y",
  summary: "“Not just X, but Y” building a contrast the content does not need.",
  description: notJustButMessage,
  examples: [
    {
      text: "It is not just a tool, but a way of life.",
      suggestion: "It is a tool and a way of life.",
    },
    { text: "This is not merely a bug, but a design flaw." },
  ],
};

export const structureRuleTexts: Partial<Record<ErrorId, RuleText>> = {
  [ErrorId.NO_NOT_JUST_BUT]: notJustBut,
  ...Object.fromEntries(
    (Object.entries(tellTexts) as [ReportedTell, TellText][]).map(
      ([kind, text]) => [
        tellRuleIds[kind],
        { ...text, description: tellMessages[kind] },
      ],
    ),
  ),
};
