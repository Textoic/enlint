import stagingTells, { type StagingKind } from "./staging-tells.js";
import type { ParsedToken } from "./types/index.js";

export type TellKind =
  | "teaser"
  | "which-tail"
  | "precise-figure"
  | "beat-comparison"
  | "can-cannot"
  | "parallel-pair"
  | "hindsight-closer"
  | StagingKind;

export type Tell = { kind: TellKind; start: number; end: number };

const isWord = ({ xpos }: ParsedToken) => xpos !== "PUNCT";

const formOf = ({ form }: ParsedToken) => form.toLowerCase();

const endOf = ({ form, misc: { at } }: ParsedToken) => at + form.length;

const spanOf = (kind: TellKind, from: ParsedToken, to: ParsedToken): Tell => ({
  kind,
  start: from.misc.at,
  end: endOf(to),
});

const lastWord = (tokens: ParsedToken[]) => [...tokens].reverse().find(isWord);

const wholeSentence = (kind: TellKind, tokens: ParsedToken[]): Tell[] => {
  const first = tokens.find(isWord);
  const last = lastWord(tokens);
  return first && last ? [spanOf(kind, first, last)] : [];
};

const punctuationOf = (tokens: ParsedToken[]) =>
  tokens.map(({ feats: { PunctType } }) => PunctType);

const textOf = (tokens: ParsedToken[]) =>
  tokens
    .filter(isWord)
    .map(formOf)
    .join(" ")
    .replace(/ (['’])/gu, "$1");

const TEASERS = [
  /\bone more (?:thing|effect|reason|point|benefit|trick|detail|catch|problem|step|idea|bonus)\b/u,
  /\b(?:and|but) (?:it|that|this)(?:['’]s| is) the (?:one|part|bit) (?:i|you|we)\b/u,
  /\bthe best part\b/u,
  /\bhere(?:['’]s| is) the (?:thing|kicker|catch|twist|secret|deal)\b/u,
];

const teaser = (tokens: ParsedToken[]): Tell[] => {
  const text = textOf(tokens);
  return TEASERS.some((pattern) => pattern.test(text))
    ? wholeSentence("teaser", tokens)
    : [];
};

const LINKS = new Set(["is", "was", "'s", "’s"]);

const POINTERS = new Set(["the", "what", "why", "where", "how", "exactly"]);

const opensWhichTail = (tokens: ParsedToken[], at: number) =>
  tokens[at].feats.PunctType === "Comm" &&
  formOf(tokens[at + 1] ?? tokens[at]) === "which" &&
  LINKS.has(formOf(tokens[at + 2] ?? tokens[at])) &&
  POINTERS.has(formOf(tokens[at + 3] ?? tokens[at]));

const whichTail = (tokens: ParsedToken[]): Tell[] => {
  const opening = tokens.find((_, at) => opensWhichTail(tokens, at));
  const last = lastWord(tokens);
  return opening && last ? [spanOf("which-tail", opening, last)] : [];
};

const LONG_DECIMAL = /^\d+\.\d{3,}$/u;

const DECIMAL = /^\d+\.\d+$/u;

const MULTIPLIERS = new Set(["times", "x", "×", "*"]);

const showsArithmetic = (tokens: ParsedToken[], at: number) =>
  DECIMAL.test(tokens[at].form) &&
  MULTIPLIERS.has(formOf(tokens[at + 1] ?? tokens[at])) &&
  DECIMAL.test(tokens[at + 2]?.form ?? "");

const preciseFigures = (tokens: ParsedToken[]): Tell[] =>
  tokens.flatMap((token, at) => {
    if (showsArithmetic(tokens, at)) {
      return [spanOf("precise-figure", token, tokens[at + 2])];
    }

    const insideArithmetic = at >= 2 && showsArithmetic(tokens, at - 2);
    return LONG_DECIMAL.test(token.form) && !insideArithmetic
      ? [spanOf("precise-figure", token, token)]
      : [];
  });

const HELPERS = new Set([
  "can",
  "could",
  "will",
  "would",
  "shall",
  "should",
  "may",
  "might",
  "must",
  "do",
]);

const NEGATORS = new Set([
  "not",
  "never",
  "no",
  "nothing",
  "none",
  "hardly",
  "barely",
  "neither",
  "nor",
]);

const wordOf = (token: ParsedToken) => token.lemma ?? formOf(token);

const isHelper = (token: ParsedToken) =>
  HELPERS.has(wordOf(token)) || HELPERS.has(formOf(token));

const isNegator = (token: ParsedToken) =>
  token.lemma === "not" || NEGATORS.has(formOf(token));

const isAdverb = ({ xpos }: ParsedToken) => xpos === "ADV";

const isDeterminer = ({ xpos, feats }: ParsedToken) =>
  xpos === "ADJ" && feats.PronType != null;

const isFigure = ({ form }: ParsedToken) => /^\d/u.test(form);

const isPersonalPronoun = ({ xpos, feats }: ParsedToken) =>
  xpos === "NOUN" && feats.PronType === "Prs";

const isName = ({ id, form }: ParsedToken) => id > 0 && /^\p{Lu}/u.test(form);

const endsInIng = (token: ParsedToken) => formOf(token).endsWith("ing");

const single = (kind: TellKind, token: ParsedToken) =>
  spanOf(kind, token, token);

const HELPER_REACH = 6;

const followsAHelper = (words: ParsedToken[], at: number) =>
  words.slice(Math.max(0, at - HELPER_REACH), at).some(isHelper);

const isMissedByTheParser = ({ xpos }: ParsedToken) => xpos !== "VERB";

const LITERAL_BEATERS = new Set([
  "heart",
  "hearts",
  "pulse",
  "drum",
  "drums",
  "drummer",
  "rain",
  "sun",
  "wings",
  "waves",
  "cook",
  "chef",
]);

const isBeatAsVerb = (words: ParsedToken[], at: number) => {
  const form = formOf(words[at]);
  return form === "beats" || (form === "beat" && followsAHelper(words, at));
};

const subjectBefore = (words: ParsedToken[], at: number) =>
  words
    .slice(0, at)
    .reverse()
    .find((word) => !isHelper(word) && !isAdverb(word) && word.lemma !== "not");

const canBeatFiguratively = (subject: ParsedToken | undefined) =>
  subject != null &&
  formOf(subject) !== "to" &&
  !isDeterminer(subject) &&
  !isPersonalPronoun(subject) &&
  !isName(subject) &&
  !LITERAL_BEATERS.has(formOf(subject));

const PEOPLE = new Set([
  "me",
  "him",
  "her",
  "us",
  "them",
  "his",
  "their",
  "my",
  "your",
  "our",
]);

const RATES = new Set(["a", "an", "per", "each", "every"]);

const isNominal = ({ xpos }: ParsedToken) => xpos === "NOUN" || xpos === "ADJ";

const opensAnObject = (token: ParsedToken | undefined) =>
  token != null &&
  !isName(token) &&
  !PEOPLE.has(formOf(token)) &&
  (isNominal(token) || (token.xpos === "VERB" && endsInIng(token)));

const countsBeats = (
  subject: ParsedToken | undefined,
  next: ParsedToken | undefined,
) =>
  subject != null &&
  next != null &&
  isFigure(subject) &&
  RATES.has(formOf(next));

const beatComparisons = (tokens: ParsedToken[]): Tell[] => {
  const words = tokens.filter(isWord);
  return words
    .filter(
      (word, at) =>
        isMissedByTheParser(word) &&
        isBeatAsVerb(words, at) &&
        canBeatFiguratively(subjectBefore(words, at)) &&
        opensAnObject(tokens[word.id + 1]) &&
        !countsBeats(subjectBefore(words, at), tokens[word.id + 1]),
    )
    .map((word) => single("beat-comparison", word));
};

type Ability = {
  can: ParsedToken;
  refused: boolean;
  subject: string | undefined;
  verb: ParsedToken | undefined;
};

const subjectWordOf = (tokens: ParsedToken[], can: ParsedToken) => {
  const before = tokens[can.id - 1] as ParsedToken | undefined;
  return before != null && isWord(before) ? formOf(before) : undefined;
};

const verbAfter = (tokens: ParsedToken[], can: ParsedToken) => {
  const following = tokens
    .slice(can.id + 1)
    .find((token) => !isNegator(token) && !isAdverb(token));
  return following != null && isWord(following) ? following : undefined;
};

const REFUSALS = new Set(["not", "never"]);

const isRefusal = (token: ParsedToken | undefined) =>
  token != null && REFUSALS.has(wordOf(token));

const isTheVerbCan = (tokens: ParsedToken[], token: ParsedToken) => {
  const before = tokens[token.id - 1] as ParsedToken | undefined;
  return formOf(token) === "can" && !(before != null && isDeterminer(before));
};

const abilitiesIn = (tokens: ParsedToken[]): Ability[] =>
  tokens
    .filter((token) => isTheVerbCan(tokens, token))
    .map((can) => ({
      can,
      refused: isRefusal(tokens[can.id + 1]),
      subject: subjectWordOf(tokens, can),
      verb: verbAfter(tokens, can),
    }));

const sharesAWord = (first: string | undefined, second: string | undefined) =>
  first != null && first === second;

const answers = (granted: Ability, refused: Ability) =>
  refused.verb == null
    ? !sharesAWord(granted.subject, refused.subject)
    : sharesAWord(granted.subject, refused.subject) ||
      sharesAWord(granted.verb && wordOf(granted.verb), wordOf(refused.verb));

const LATEST_REFUSAL = 5;

const openingRefusal = (tokens: ParsedToken[]) => {
  const [first] = abilitiesIn(tokens) as (Ability | undefined)[];
  const opening = tokens.filter(isWord).slice(0, LATEST_REFUSAL + 1);
  return first?.refused && opening.includes(first.can) ? first : undefined;
};

const CLAUSE_BREAKS = new Set(["Comm", "Semi", "Dash", "Colo"]);

const CONTRASTS = new Set(["but", "yet"]);

const isClauseBreak = (token: ParsedToken) =>
  CLAUSE_BREAKS.has(token.feats.PunctType ?? "") ||
  CONTRASTS.has(formOf(token));

const opensAClauseAfter = (
  tokens: ParsedToken[],
  granted: ParsedToken,
  refused: ParsedToken,
) => {
  const between = tokens.slice(granted.id + 1, refused.id);
  const lastBreak = between.map(isClauseBreak).lastIndexOf(true);
  const opening = between.slice(lastBreak + 1);
  return lastBreak !== -1 && opening.length <= LATEST_REFUSAL;
};

const closesTheSentence = (tokens: ParsedToken[], { can, verb }: Ability) => {
  const last = lastWord(tokens);
  return last === verb || last === tokens[can.id + 1];
};

const LIGHT_VERBS = new Set(["be", "do", "have"]);

const JOINERS = new Set(["and", "but", "yet", "or", "so", "because"]);

const opensAClause = (token: ParsedToken) =>
  token.xpos === "PUNCT" || JOINERS.has(formOf(token));

const echoesAnEarlierVerb = (tokens: ParsedToken[], { can, verb }: Ability) => {
  const clause = tokens.slice(
    tokens.slice(0, can.id).map(opensAClause).lastIndexOf(true) + 1,
    can.id,
  );
  return (
    verb != null &&
    !LIGHT_VERBS.has(wordOf(verb)) &&
    clause.some((token) => wordOf(token) === wordOf(verb))
  );
};

const refusesWithinTheSentence = (tokens: ParsedToken[]) => {
  const abilities = abilitiesIn(tokens);
  const refusal = abilities[abilities.length - 1] as Ability | undefined;
  if (!refusal?.refused) {
    return false;
  }

  const closes = closesTheSentence(tokens, refusal);
  const isAnswered = abilities.some(
    (ability) =>
      !ability.refused &&
      answers(ability, refusal) &&
      ((closes && refusal.verb == null) ||
        opensAClauseAfter(tokens, ability.can, refusal.can)),
  );
  return isAnswered || (closes && echoesAnEarlierVerb(tokens, refusal));
};

const splitAbilities = (tokens: ParsedToken[]): Tell[] =>
  refusesWithinTheSentence(tokens) ? wholeSentence("can-cannot", tokens) : [];

const isSpoken = (tokens: ParsedToken[]) =>
  punctuationOf(tokens).some((mark) => mark === "Quot" || mark === "Qest");

const runsOn = (tokens: ParsedToken[], next: ParsedToken[]) => {
  const last = tokens[tokens.length - 1] as ParsedToken | undefined;
  const [first] = next as (ParsedToken | undefined)[];
  return (
    last != null &&
    first != null &&
    /^[\p{L}\p{N}]/u.test(first.form) &&
    first.misc.at - endOf(last) <= 1
  );
};

const followsOn = (tokens: ParsedToken[], next: ParsedToken[]) =>
  runsOn(tokens, next) &&
  !isSpoken(tokens) &&
  !isSpoken(next) &&
  !refusesWithinTheSentence(tokens);

const pairedAbilities = (
  tokens: ParsedToken[],
  next: ParsedToken[] | undefined,
): Tell[] => {
  const refusal = next && followsOn(tokens, next) && openingRefusal(next);
  const first = tokens.find(isWord);
  const last = next && lastWord(next);
  const isAnswered =
    refusal != null &&
    refusal !== false &&
    abilitiesIn(tokens).some(
      (ability) => !ability.refused && answers(ability, refusal),
    );
  return isAnswered && first && last ? [spanOf("can-cannot", first, last)] : [];
};

const wordsOf = (tokens: ParsedToken[]) => tokens.filter(isWord);

const isPointer = ({ xpos, feats: { PronType } }: ParsedToken) =>
  xpos === "NOUN" && (PronType === "Prs" || PronType === "Dem");

const isUnspoken = (tokens: ParsedToken[], next: ParsedToken[]) =>
  runsOn(tokens, next) && !isSpoken(tokens) && !isSpoken(next);

const HINDSIGHT_CLOSER = /\b(?:to (?:begin|start) with|in the first place)$/u;

const isPastForm = (token: ParsedToken) =>
  token.feats.Tense === "Past" && ["VERB", "ADJ"].includes(token.xpos ?? "");

const hindsightClosers = (tokens: ParsedToken[]): Tell[] =>
  !isSpoken(tokens) &&
  tokens.some(isPastForm) &&
  HINDSIGHT_CLOSER.test(textOf(tokens))
    ? wholeSentence("hindsight-closer", tokens)
    : [];

const SHORTEST_TWIN = 3;

const LONGEST_TWIN = 9;

const TWIN_SLACK = 2;

const TWIN_OPENING = 3;

const isTwinSized = (tokens: ParsedToken[]) =>
  wordsOf(tokens).length >= SHORTEST_TWIN &&
  wordsOf(tokens).length <= LONGEST_TWIN;

const openingShapeOf = (tokens: ParsedToken[]) =>
  wordsOf(tokens)
    .slice(0, TWIN_OPENING)
    .map(({ xpos }) => xpos)
    .join(" ");

const LINKING = new Set(["be", "do"]);

const actionsOf = (tokens: ParsedToken[]) =>
  tokens
    .filter((token) => token.xpos === "VERB" && !LINKING.has(wordOf(token)))
    .map(wordOf);

const sharesAnAction = (tokens: ParsedToken[], next: ParsedToken[]) =>
  actionsOf(next).some((verb) => actionsOf(tokens).includes(verb));

const opensOnANamedThing = (tokens: ParsedToken[]) => {
  const [first] = wordsOf(tokens);
  return first.xpos !== "VERB" && first.feats.PronType !== "Prs";
};

const pointsBack = (next: ParsedToken[]) => next.some(isPointer);

const isBuiltAlike = (tokens: ParsedToken[], next: ParsedToken[]) =>
  Math.abs(wordsOf(tokens).length - wordsOf(next).length) <= TWIN_SLACK &&
  openingShapeOf(tokens) === openingShapeOf(next) &&
  opensOnANamedThing(tokens) &&
  !pointsBack(next) &&
  sharesAnAction(tokens, next);

const parallelPairs = (
  tokens: ParsedToken[],
  next: ParsedToken[] | undefined,
): Tell[] => {
  const first = tokens.find(isWord);
  const last = next && lastWord(next);
  const isPair =
    next != null &&
    isTwinSized(tokens) &&
    isTwinSized(next) &&
    isUnspoken(tokens, next) &&
    isBuiltAlike(tokens, next);
  return isPair && first && last ? [spanOf("parallel-pair", first, last)] : [];
};

const DETECTORS: ((
  tokens: ParsedToken[],
  next: ParsedToken[] | undefined,
) => Tell[])[] = [
  teaser,
  whichTail,
  preciseFigures,
  beatComparisons,
  splitAbilities,
  pairedAbilities,
  hindsightClosers,
  parallelPairs,
];

export default (sentences: ParsedToken[][]): Tell[] => [
  ...sentences.flatMap((tokens, at) =>
    DETECTORS.flatMap((detector) => detector(tokens, sentences[at + 1])),
  ),
  ...stagingTells(sentences),
];
