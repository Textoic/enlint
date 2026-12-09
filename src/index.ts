import {
  CaseRuleId,
  ErrorId,
  type AdpositionType,
  type Config,
  type IgnoredCases,
  type LexicalDensityOptions,
  type LexicalFeatures,
  type LintError,
  type MorphCase,
  type NominalNumber,
  type ParsedText,
  type ParsedToken,
  type PosTag,
  type PronounType,
  type PunctuationType,
  type Rule,
  type RuleOptions,
  type Suggestion,
  type Tense,
  type TokenPosition,
  type VerbForm,
  type VerbMood,
  type VerbPerson,
} from "./types/index.js";
import noAbsolutePhrases from "./rules/no-absolute-phrases.js";
import noStackedHedges from "./rules/no-stacked-hedges.js";
import noBadWords, {
  type BadWordCategory,
  type BadWordEntry,
} from "./rules/no-bad-words.js";
import noConvolutedSentences from "./rules/no-convoluted-sentences.js";
import noExplainedAntonyms from "./rules/no-explained-antonyms.js";
import noExplainedIntensifiers from "./rules/no-explained-intensifiers.js";
import noHighLexicalDensity from "./rules/no-high-lexical-density.js";
import noMixedDialects from "./rules/no-mixed-dialects.js";
import noNegatedContrasts from "./rules/no-negated-contrasts.js";
import noNotJustBut from "./rules/no-not-just-but.js";
import noNestedClauses from "./rules/no-nested-clauses.js";
import noNounClusters from "./rules/no-noun-clusters.js";
import noPassiveSentences from "./rules/no-passive-sentences.js";
import noSimiles from "./rules/no-similes.js";
import noSpecialPunctuation from "./rules/no-special-punctuation.js";
import noUnmarkedRelatives from "./rules/no-unmarked-relatives.js";
import { beatComparisons, tellRules } from "./structure-tells.js";
import {
  defaultPreset,
  presetNames,
  presetSeverities,
  presetSeverity,
  removedRuleIds,
  replacedRuleIds,
  ruleDefaults,
  type PresetName,
  type RuleCategory,
  type Severity,
} from "./presets.js";
import {
  defaultDialect,
  dialectErrorCounts,
  dialectNames,
  dialects,
  preferredDialect,
  type Dialect,
} from "./dialects.js";

export {
  CaseRuleId,
  ErrorId,
  defaultDialect,
  defaultPreset,
  dialectErrorCounts,
  dialectNames,
  dialects,
  preferredDialect,
  presetNames,
  presetSeverities,
  presetSeverity,
  removedRuleIds,
  replacedRuleIds,
  ruleDefaults,
};
export type {
  AdpositionType,
  BadWordCategory,
  Dialect,
  PresetName,
  RuleCategory,
  Severity,
  BadWordEntry,
  Config,
  IgnoredCases,
  LexicalDensityOptions,
  LexicalFeatures,
  LintError,
  MorphCase,
  NominalNumber,
  ParsedText,
  ParsedToken,
  PosTag,
  PronounType,
  PunctuationType,
  Rule,
  RuleOptions,
  Suggestion,
  Tense,
  TokenPosition,
  VerbForm,
  VerbMood,
  VerbPerson,
};

const {
  NO_ABSOLUTE_PHRASES,
  NO_BAD_WORDS,
  NO_CONVOLUTED_SENTENCES,
  NO_EXPLAINED_ANTONYMS,
  NO_EXPLAINED_INTENSIFIERS,
  NO_HIGH_LEXICAL_DENSITY,
  NO_MIXED_DIALECTS,
  NO_NEGATED_CONTRASTS,
  NO_NESTED_CLAUSES,
  NO_NOUN_CLUSTERS,
  NO_PASSIVE_SENTENCES,
  NO_SIMILES,
  NO_SPECIAL_PUNCTUATION,
  NO_UNMARKED_RELATIVES,
  NO_NOT_JUST_BUT,
  NO_STACKED_HEDGES,
} = ErrorId;

const rules: [ErrorId, Rule][] = [
  [NO_PASSIVE_SENTENCES, noPassiveSentences],

  [NO_EXPLAINED_ANTONYMS, noExplainedAntonyms],
  [NO_EXPLAINED_INTENSIFIERS, noExplainedIntensifiers],

  [NO_NOUN_CLUSTERS, noNounClusters],
  [NO_HIGH_LEXICAL_DENSITY, noHighLexicalDensity],
  [NO_NESTED_CLAUSES, noNestedClauses],
  [NO_CONVOLUTED_SENTENCES, noConvolutedSentences],
  [NO_UNMARKED_RELATIVES, noUnmarkedRelatives],
  [NO_SIMILES, noSimiles],
  [NO_SPECIAL_PUNCTUATION, noSpecialPunctuation],
  [NO_NOT_JUST_BUT, noNotJustBut],
  [NO_STACKED_HEDGES, noStackedHedges],
  ...tellRules,
  [NO_NEGATED_CONTRASTS, noNegatedContrasts],
  [NO_ABSOLUTE_PHRASES, noAbsolutePhrases],

  [
    NO_BAD_WORDS,
    (sentences, config) => [
      ...noBadWords(sentences),
      ...beatComparisons(sentences, config),
    ],
  ],
  [NO_MIXED_DIALECTS, noMixedDialects],
];

export const configForPreset = (preset: PresetName): Config => ({
  locale: defaultDialect,
  ...Object.fromEntries(
    Object.entries(presetSeverities(preset)).map(([id, severity]) => [
      id,
      severity !== "off",
    ]),
  ),
});

export const defaults: Config = configForPreset(defaultPreset);

const overlaps = (one: LintError, other: LintError) =>
  one.start < other.end && other.start < one.end;

const offersReplacement = ({ suggestions }: LintError) =>
  (suggestions ?? []).some(({ range: [start, end] }) => end > start);

const widthOf = ({ start, end }: LintError) => end - start;

const widestFirst = (one: LintError, other: LintError) =>
  widthOf(other) - widthOf(one) || one.start - other.start;

const byPosition = (one: LintError, other: LintError) =>
  one.start - other.start || one.end - other.end;

const supersedes = (keeper: LintError, problem: LintError) =>
  overlaps(keeper, problem) &&
  (offersReplacement(keeper) || keeper.id === problem.id);

const settled = (problems: LintError[]): LintError[] =>
  [...problems]
    .sort(widestFirst)
    .reduce(
      (kept: LintError[], problem) =>
        kept.some((keeper) => supersedes(keeper, problem))
          ? kept
          : [...kept, problem],
      [],
    )
    .sort(byPosition);

export const caseKey = (key: string) => key.trim().toLowerCase();

const ignoredKeysOf = (ignore: IgnoredCases = {}) =>
  new Map(
    Object.entries(ignore).map(([id, keys]) => [
      id,
      new Set((keys ?? []).map(caseKey)),
    ]),
  );

const isIgnoredBy =
  (ignored: Map<string, Set<string>>) =>
  ({ id, case: key }: LintError) =>
    key != null && (ignored.get(id)?.has(caseKey(key)) ?? false);

export const withoutIgnoredCases = (
  problems: LintError[],
  ignore: IgnoredCases | undefined,
) => {
  const isIgnored = isIgnoredBy(ignoredKeysOf(ignore));
  return problems.filter((problem) => !isIgnored(problem));
};

const reported = (sentences: ParsedToken[][], config: Config) =>
  rules.reduce(
    (lintErrors: LintError[], [id, rule]) =>
      config[id] ? lintErrors.concat(rule(sentences, config)) : lintErrors,
    [],
  );

export default (sentences: ParsedToken[][], config: Config = defaults) =>
  settled(withoutIgnoredCases(reported(sentences, config), config.ignore));
