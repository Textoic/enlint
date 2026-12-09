import { notJustButMessage } from "./rules/no-not-just-but.js";
import {
  tellMessages,
  tellRuleIds,
  type ReportedTell,
} from "./structure-tells.js";
import { ErrorId } from "./types/index.js";

export type RuleText = {
  name: string;
  summary: string;
  description: string;
};

type TellText = Omit<RuleText, "description">;

const tellTexts: Record<ReportedTell, TellText> = {
  teaser: {
    name: "Teasers",
    summary: "Announcing an idea and praising it before giving it.",
  },
  "which-tail": {
    name: "Commenting tails",
    summary: "A “, which…” tail that comments on its own sentence.",
  },
  "precise-figure": {
    name: "Spurious precision",
    summary: "Figures given to more digits than the point needs.",
  },
  "can-cannot": {
    name: "Can, then can't",
    summary: "A “can” set against a “can't” for effect.",
  },
  "parallel-pair": {
    name: "Slogan pairs",
    summary: "Two short sentences built on one mould.",
  },
  "hindsight-closer": {
    name: "“To begin with” stings",
    summary: "A sentence that ends on “to begin with” or “in the first place”.",
  },
  "answered-question": {
    name: "Self-answered questions",
    summary: "A question asked only to be answered at once.",
  },
  "staged-example": {
    name: "Staged examples",
    summary: "An example staged as an order to the reader.",
  },
  "repeated-opener": {
    name: "Repeated openers",
    summary: "Three or more sentences in a row that open the same way.",
  },
  triad: {
    name: "Rule of three",
    summary: "Three describing words in a row.",
  },
};

const notJustBut: RuleText = {
  name: "Not just X but Y",
  summary: "“Not just X, but Y” building a contrast the content does not need.",
  description: notJustButMessage,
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
