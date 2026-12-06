import { tellRuleIds } from "./structure-tells.js";
import { ErrorId } from "./types/index.js";

export type Severity = "off" | "hint" | "info" | "warn" | "error";

export type PresetName = "human" | "ai";

export const presetNames: PresetName[] = ["human", "ai"];

export const defaultPreset: PresetName = "human";

export type RuleCategory = "structure" | "words";

type Defaults = { category: RuleCategory; human: Severity; ai: Severity };

const always = (category: RuleCategory, severity: Severity): Defaults => ({
  category,
  human: severity,
  ai: severity,
});

const forAiOnly = (category: RuleCategory, severity: Severity): Defaults => ({
  category,
  human: "off",
  ai: severity,
});

export const ruleDefaults: Record<ErrorId, Defaults> = {
  [ErrorId.NO_ABSOLUTE_PHRASES]: forAiOnly("structure", "warn"),
  [ErrorId.NO_BAD_WORDS]: always("words", "warn"),
  [ErrorId.NO_CONVOLUTED_SENTENCES]: always("structure", "info"),
  [ErrorId.NO_EXPLAINED_ANTONYMS]: always("words", "warn"),
  [ErrorId.NO_EXPLAINED_INTENSIFIERS]: always("words", "warn"),
  [ErrorId.NO_HIGH_LEXICAL_DENSITY]: always("structure", "info"),
  [ErrorId.NO_MIXED_DIALECTS]: always("words", "warn"),
  [ErrorId.NO_NEGATED_CONTRASTS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_NESTED_CLAUSES]: always("structure", "info"),
  [ErrorId.NO_NOUN_CLUSTERS]: always("structure", "info"),
  [ErrorId.NO_PASSIVE_SENTENCES]: always("structure", "warn"),
  [ErrorId.NO_SIMILES]: forAiOnly("words", "info"),
  [ErrorId.NO_SPECIAL_PUNCTUATION]: always("words", "info"),
  [ErrorId.NO_UNMARKED_RELATIVES]: forAiOnly("structure", "info"),
  [ErrorId.NO_NOT_JUST_BUT]: forAiOnly("structure", "warn"),
  [ErrorId.NO_TEASERS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_ANNOUNCEMENTS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_WHICH_TAILS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_PRECISE_FIGURES]: forAiOnly("words", "warn"),
  [ErrorId.NO_CAN_CANNOT]: forAiOnly("structure", "warn"),
  [ErrorId.NO_SPLIT_CONTRASTS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_REASONED_ECHOES]: forAiOnly("structure", "warn"),
  [ErrorId.NO_STACCATO_RUNS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_PARALLEL_PAIRS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_VERDICT_CLOSERS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_HINDSIGHT_CLOSERS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_PAST_CLEFTS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_VAGUE_ACTORS]: forAiOnly("words", "warn"),
  [ErrorId.NO_NAMED_FEELINGS]: forAiOnly("words", "warn"),
  [ErrorId.NO_ANSWERED_QUESTIONS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_STAGED_EXAMPLES]: forAiOnly("structure", "warn"),
  [ErrorId.NO_REPEATED_OPENERS]: forAiOnly("structure", "warn"),
  [ErrorId.NO_TRIADS]: forAiOnly("structure", "warn"),
};

export const replacedRuleIds: Record<string, ErrorId[]> = {
  "no-bad-sentence-structures": [
    ErrorId.NO_NOT_JUST_BUT,
    ...Object.values(tellRuleIds),
  ],
};

export const presetSeverity = (preset: PresetName, id: ErrorId): Severity =>
  ruleDefaults[id][preset];

export const presetSeverities = (preset: PresetName) =>
  Object.fromEntries(
    (Object.keys(ruleDefaults) as ErrorId[]).map((id) => [
      id,
      presetSeverity(preset, id),
    ]),
  ) as Record<ErrorId, Severity>;
