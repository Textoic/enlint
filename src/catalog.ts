import { antonyms } from "./antonyms.js";
import {
  categoryMessages,
  entries,
  type BadWordCategory,
} from "./rules/no-bad-words.js";
import { intensifierDictionary } from "./rules/no-explained-intensifiers.js";
import { ruleExamples, type RuleExample } from "./rule-examples.js";
import { ruleDefaults, type RuleCategory, type Severity } from "./presets.js";
import {
  structureRuleTexts,
  type RuleText,
} from "./structure-catalog.js";
import { CaseRuleId, ErrorId } from "./types/index.js";

export type { RuleExample };

export type RuleInfo = {
  id: ErrorId;
  name: string;
  summary: string;
  description: string;
  examples: RuleExample[];
  category: RuleCategory;
  severity: { human: Severity; ai: Severity };
  enabledByDefault: boolean;
  hasCases: boolean;
};

export type RuleCase = {
  key: string;
  label: string;
  suggestions: string[];
  group?: string;
};

const ownTexts: Partial<Record<ErrorId, RuleText>> = {
  [ErrorId.NO_ABSOLUTE_PHRASES]: {
    name: "Absolute phrases",
    summary: "Putting a participle phrase before the main sentence.",
    description:
      "Absolute phrases put the modifier ahead of the action and make the reader wait for the point. Turn the phrase into its own clause or sentence.",
  },
  [ErrorId.NO_BAD_WORDS]: {
    name: "Bad words",
    summary: "Clichés, filler, hedges and words common in AI writing.",
    description:
      "A list of words and expressions that dilute prose: clichés, empty phrases, hedges, formalisms, redundancies and the vocabulary that marks machine-written text.",
  },
  [ErrorId.NO_CONVOLUTED_SENTENCES]: {
    name: "Convoluted sentences",
    summary: "More than three clause joins in one sentence.",
    description: "Sentences that combine too many clauses together",
  },
  [ErrorId.NO_EXPLAINED_ANTONYMS]: {
    name: "Explained antonyms",
    summary: "“not X” where there's a better word to say the same.",
    description:
      "A negated word makes the reader build the opposite themselves. When a clear antonym exists, use it. Gradable or ambiguous words are left alone.",
  },
  [ErrorId.NO_EXPLAINED_INTENSIFIERS]: {
    name: "Explained intensifiers",
    summary: "“very X” where there's a better word to say the same.",
    description:
      "“Very” and “really” prop up a weak word. Replace the pair with a word that carries the intensity on its own.",
  },
  [ErrorId.NO_HIGH_LEXICAL_DENSITY]: {
    name: "High lexical density",
    summary: "Long, noun-heavy sentences with several nominalizations.",
    description:
      "A high share of nouns and adjectives alone does not make a sentence difficult. This rule also looks for several known action nouns, a prepositional complement, and a finite verb. It skips enumerations. Try expressing the actions as verbs.",
  },
  [ErrorId.NO_MIXED_DIALECTS]: {
    name: "Mixed dialects",
    summary: "British and American spellings in the same text.",
    description:
      "Pick one dialect and keep to it. The rule follows the configured locale.",
  },
  [ErrorId.NO_NEGATED_CONTRASTS]: {
    name: "Negated contrasts",
    summary: "Defining something by what it is not.",
    description:
      "“X, not Y” and “not just X, but also Y” make the reader hold the wrong idea before discarding it. Keep the positive half.",
  },
  [ErrorId.NO_NESTED_CLAUSES]: {
    name: "Nested clauses",
    summary: "Clauses stacked between a subject and its verb.",
    description:
      "Two or more unfinished clauses between a subject and its verb force the reader to hold every subject until the verbs arrive.",
  },
  [ErrorId.NO_NOUN_CLUSTERS]: {
    name: "Noun clusters",
    summary: "Four or more nouns in a row.",
    description:
      "Long chains of nouns hide how the words relate. Break the chain with prepositions or a verb (ASD-STE100 rule 2.1).",
  },
  [ErrorId.NO_PASSIVE_SENTENCES]: {
    name: "Passive sentences",
    summary: "Full passives, with an active rewrite.",
    description:
      "A passive with its agent present hides who acted until the end. Put the actor first.",
  },
  [ErrorId.NO_STACKED_HEDGES]: {
    name: "Stacked hedges",
    summary: "Two or more hedges on one claim.",
    description:
      "“Might possibly”, “may perhaps suggest that it could”: each hedge after the first adds doubt the claim does not need. Keep one hedge, the one that says how sure you are.",
  },
  [ErrorId.NO_SIMILES]: {
    name: "Similes",
    summary: "Comparisons with “like” or “as”.",
    description:
      "A simile asks the reader to translate an image back into a fact. Say the fact.",
  },
  [ErrorId.NO_SPECIAL_PUNCTUATION]: {
    name: "Special punctuation",
    summary: "Em and en dashes between words.",
    description:
      "The em dash is the single most model-skewed mark in modern prose. Use a comma, a colon or a full stop instead.",
  },
  [ErrorId.NO_UNMARKED_RELATIVES]: {
    name: "Unmarked relatives",
    summary:
      "A noun with a relative clause standing alone as a sentence, with no main verb.",
    description:
      "A sentence made of a noun and an unmarked relative clause about it: the clause has its own subject and verb, but the noun never gets one, so the reader waits for a main verb that never comes. Give the noun a verb of its own, or attach the phrase to a full sentence. A relative clause inside a full sentence is left alone.",
  },
};

const caseRuleIds: string[] = Object.values(CaseRuleId);

export const hasCases = (id: string): id is CaseRuleId =>
  caseRuleIds.includes(id);

const ruleTexts = { ...ownTexts, ...structureRuleTexts } as Record<
  ErrorId,
  RuleText
>;

export const ruleCatalog: RuleInfo[] = Object.values(ErrorId).map((id) => {
  const { category, human, ai } = ruleDefaults[id];
  return {
    id,
    ...ruleTexts[id],
    examples: ruleExamples[id],
    category,
    severity: { human, ai },
    enabledByDefault: human !== "off",
    hasCases: hasCases(id),
  };
});

export const ruleInfo = (id: string): RuleInfo | undefined =>
  ruleCatalog.find((rule) => rule.id === id);

const categoryNames: Record<BadWordCategory, string> = {
  ai: "AI writing",
  cliche: "Clichés",
  empty: "Empty phrases",
  "explained-verb": "Explained verbs",
  formalism: "Formalisms",
  hedge: "Hedges",
  opinion: "Opinion markers",
  redundancy: "Redundancies",
  variation: "Inelegant variations",
};

const readableSuggestion = (suggestion: string) =>
  suggestion.replace(/:inflect\((\w+)\)/gu, "$1") || "(delete)";

const badWordCases = (): RuleCase[] =>
  entries.map(({ phrase, category, suggestions, message }) => ({
    key: phrase,
    label: phrase,
    suggestions: suggestions?.map(readableSuggestion) ?? [
      message ?? categoryMessages[category],
    ],
    group: categoryNames[category],
  }));

const intensifierCases = (): RuleCase[] =>
  Object.entries(intensifierDictionary).map(([lemma, suggestions]) => ({
    key: lemma,
    label: `very ${lemma}`,
    suggestions,
  }));

const antonymCases = (): RuleCase[] =>
  Object.entries(antonyms).map(([lemma, byTag]) => ({
    key: lemma,
    label: `not ${lemma}`,
    suggestions: [...new Set(Object.values(byTag))],
  }));

const casesByRule: Record<CaseRuleId, () => RuleCase[]> = {
  [CaseRuleId.NO_BAD_WORDS]: badWordCases,
  [CaseRuleId.NO_EXPLAINED_ANTONYMS]: antonymCases,
  [CaseRuleId.NO_EXPLAINED_INTENSIFIERS]: intensifierCases,
};

export const casesOf = (id: string): RuleCase[] =>
  hasCases(id) ? casesByRule[id]() : [];
