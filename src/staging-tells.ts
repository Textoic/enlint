import type { ParsedToken } from "./types/index.js";

export type StagingKind =
  | "vague-actor"
  | "named-feeling"
  | "answered-question"
  | "staged-example"
  | "repeated-opener"
  | "triad";

export type StagingTell = { kind: StagingKind; start: number; end: number };

const isWord = ({ xpos }: ParsedToken) => xpos !== "PUNCT";

const formOf = ({ form }: ParsedToken) => form.toLowerCase();

const wordOf = (token: ParsedToken) => token.lemma ?? formOf(token);

const endOf = ({ form, misc: { at } }: ParsedToken) => at + form.length;

const spanOf = (
  kind: StagingKind,
  from: ParsedToken,
  to: ParsedToken,
): StagingTell => ({ kind, start: from.misc.at, end: endOf(to) });

const wordsOf = (tokens: ParsedToken[]) => tokens.filter(isWord);

const marksOf = (tokens: ParsedToken[]) =>
  tokens.map(({ feats: { PunctType } }) => PunctType);

const isQuoted = (tokens: ParsedToken[]) => marksOf(tokens).includes("Quot");

const VAGUE_PEOPLE = new Set(["somebody", "someone"]);

const isVaguePerson = (token: ParsedToken) =>
  token.xpos === "NOUN" && VAGUE_PEOPLE.has(formOf(token));

const nextWordAfter = (tokens: ParsedToken[], at: number) =>
  tokens.slice(at + 1).find((token) => isWord(token) && token.xpos !== "ADV");

const actsAsSubject = (tokens: ParsedToken[], at: number) =>
  nextWordAfter(tokens, at)?.xpos === "VERB";

const vagueActors = (tokens: ParsedToken[]): StagingTell[] =>
  tokens
    .filter(
      (token, at) =>
        isVaguePerson(token) && actsAsSubject(tokens, at) && !isQuoted(tokens),
    )
    .map((token) => spanOf("vague-actor", token, token));

const EMOTIONS = new Set([
  "admiration",
  "affection",
  "anger",
  "anguish",
  "annoyance",
  "anxiety",
  "apprehension",
  "awe",
  "betrayal",
  "contentment",
  "curiosity",
  "defeat",
  "despair",
  "determination",
  "disappointment",
  "disgust",
  "dread",
  "elation",
  "embarrassment",
  "envy",
  "euphoria",
  "excitement",
  "fear",
  "frustration",
  "fury",
  "gratitude",
  "grief",
  "guilt",
  "helplessness",
  "hope",
  "horror",
  "humiliation",
  "indignation",
  "irritation",
  "jealousy",
  "joy",
  "loneliness",
  "longing",
  "melancholy",
  "nervousness",
  "nostalgia",
  "panic",
  "pride",
  "rage",
  "regret",
  "relief",
  "resentment",
  "resolve",
  "sadness",
  "satisfaction",
  "shame",
  "sorrow",
  "tenderness",
  "terror",
  "triumph",
  "unease",
  "vindication",
]);

const SURGES = new Set([
  "flicker",
  "flood",
  "jolt",
  "knot",
  "pang",
  "ripple",
  "rush",
  "spark",
  "stab",
  "surge",
  "swell",
  "tide",
  "twinge",
  "wave",
]);

const SPREADING_VERBS = new Set([
  "bloom",
  "bubble",
  "course",
  "creep",
  "curl",
  "flood",
  "prickle",
  "rise",
  "settle",
  "spread",
  "surge",
  "tighten",
  "twist",
  "wash",
  "well",
]);

const MODIFIERS = new Set(["ADJ", "ADV"]);

const isEmotion = (token: ParsedToken | undefined) =>
  token?.xpos === "NOUN" && EMOTIONS.has(wordOf(token));

const emotionAfter = (words: ParsedToken[], at: number) =>
  words.slice(at).find((token) => !MODIFIERS.has(token.xpos));

const surgeOfFeeling = (words: ParsedToken[], at: number) => {
  const surge = words[at];
  const feeling = emotionAfter(words, at + 2);
  return SURGES.has(wordOf(surge)) &&
    formOf(words[at + 1] ?? surge) === "of" &&
    isEmotion(feeling)
    ? [spanOf("named-feeling", surge, feeling as ParsedToken)]
    : [];
};

const spreadingFeeling = (words: ParsedToken[], at: number) => {
  const feeling = words[at];
  const verb = words[at + 1] as ParsedToken | undefined;
  return isEmotion(feeling) &&
    verb?.xpos === "VERB" &&
    SPREADING_VERBS.has(wordOf(verb))
    ? [spanOf("named-feeling", feeling, verb)]
    : [];
};

const FELT_FILLERS = new Set(["ADJ", "ADV"]);

const feltFeeling = (words: ParsedToken[], at: number) => {
  const verb = words[at];
  const feeling = words
    .slice(at + 1)
    .find((token) => !FELT_FILLERS.has(token.xpos));
  return verb.xpos === "VERB" && wordOf(verb) === "feel" && isEmotion(feeling)
    ? [spanOf("named-feeling", verb, feeling as ParsedToken)]
    : [];
};

const FEELING_SHAPES = [surgeOfFeeling, spreadingFeeling, feltFeeling];

const namedFeelings = (tokens: ParsedToken[]): StagingTell[] => {
  const words = wordsOf(tokens);
  const found = words.flatMap((_, at) =>
    FEELING_SHAPES.flatMap((shape) => shape(words, at)),
  );
  return found.filter(
    (tell, at) => !found.slice(0, at).some(({ end }) => end > tell.start),
  );
};

const LONGEST_QUESTION = 6;

const LONGEST_ANSWER = 6;

const ANSWER_OPENERS = new Set(["because", "simple", "easy", "nothing"]);

const PLAIN_REPLIES = new Set(["yes", "no", "yeah", "nope", "maybe", "sure"]);

const LABELS = new Set(["q", "a"]);

const isLabelled = (words: ParsedToken[], tokens: ParsedToken[]) =>
  LABELS.has(formOf(words[0] ?? tokens[0])) && tokens[1]?.form === ":";

const isShortQuestion = (tokens: ParsedToken[]) => {
  const marks = marksOf(tokens);
  return (
    marks[marks.length - 1] === "Qest" &&
    !marks.includes("Quot") &&
    !isLabelled(wordsOf(tokens), tokens) &&
    wordsOf(tokens).length <= LONGEST_QUESTION
  );
};

const isVerbless = (words: ParsedToken[]) =>
  words.every(({ xpos }) => xpos !== "VERB");

const isAnswer = (tokens: ParsedToken[]) => {
  const words = wordsOf(tokens);
  const marks = marksOf(tokens);
  const opener = formOf(words[0] ?? tokens[0]);
  const opensWithAnswer = ANSWER_OPENERS.has(opener);
  return (
    words.length > 0 &&
    !PLAIN_REPLIES.has(opener) &&
    !isLabelled(words, tokens) &&
    !marks.includes("Qest") &&
    !marks.includes("Quot") &&
    (opensWithAnswer || (words.length <= LONGEST_ANSWER && isVerbless(words)))
  );
};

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

const answeredQuestion = (
  tokens: ParsedToken[],
  next: ParsedToken[] | undefined,
): StagingTell[] => {
  const first = wordsOf(tokens)[0] as ParsedToken | undefined;
  const answer = next == null ? [] : wordsOf(next);
  const last = answer[answer.length - 1] as ParsedToken | undefined;
  return first &&
    last &&
    next &&
    isShortQuestion(tokens) &&
    isAnswer(next) &&
    runsOn(tokens, next)
    ? [spanOf("answered-question", first, last)]
    : [];
};

const STAGING_VERBS = new Set(["consider", "imagine"]);

const EXAMPLE_TAGS = [
  ["for", "example"],
  ["for", "instance"],
];

const CLAUSE_OPENERS = new Set([
  "after",
  "because",
  "before",
  "if",
  "since",
  "so",
  "that",
  "there",
  "unless",
  "until",
  "when",
  "whether",
  "while",
]);

const LONGEST_STAGING = 10;

const hasSequence = (forms: string[], sequence: string[]) =>
  forms.some((_, at) =>
    sequence.every((form, offset) => forms[at + offset] === form),
  );

const tagsAnExample = (words: ParsedToken[]) =>
  EXAMPLE_TAGS.some((tag) => hasSequence(words.map(formOf), tag));

const namesAThing = (words: ParsedToken[]) =>
  words.length <= LONGEST_STAGING &&
  words.length >= 3 &&
  words.slice(1).every((word) => !CLAUSE_OPENERS.has(formOf(word)));

const ordersAnExample = (verb: ParsedToken, words: ParsedToken[]) =>
  (STAGING_VERBS.has(wordOf(verb)) && namesAThing(words)) ||
  (wordOf(verb) === "take" && tagsAnExample(words));

const isImperative = (verb: ParsedToken) =>
  verb.xpos === "VERB" &&
  verb.feats.Tense !== "Past" &&
  verb.feats.VerbForm !== "Part" &&
  /^\p{Lu}\p{Ll}/u.test(verb.form);

const stagedExample = (tokens: ParsedToken[]): StagingTell[] => {
  const words = wordsOf(tokens);
  const [verb] = words as (ParsedToken | undefined)[];
  const last = words[words.length - 1];
  return verb &&
    !isQuoted(tokens) &&
    isImperative(verb) &&
    ordersAnExample(verb, words)
    ? [spanOf("staged-example", verb, last)]
    : [];
};

const SHORTEST_REPEAT = 3;

const SINGLE_WORD_FRAMES = new Set(["no", "not", "never", "every", "each"]);

const openerOf = (tokens: ParsedToken[]) => {
  const words = wordsOf(tokens).map(formOf);
  return SINGLE_WORD_FRAMES.has(words[0] ?? "")
    ? (words[0] ?? "")
    : words.slice(0, 2).join(" ");
};

const isExclaimed = (tokens: ParsedToken[]) => marksOf(tokens).includes("Excl");

const isFramed = (tokens: ParsedToken[]) =>
  wordsOf(tokens).length >= 2 &&
  !isExclaimed(tokens) &&
  !isQuoted(tokens) &&
  !/^\d/u.test(tokens[0]?.form ?? "");

const repeatsFrom = (sentences: ParsedToken[][], at: number) => {
  const opener = openerOf(sentences[at]);
  let length = 1;
  while (
    at + length < sentences.length &&
    isFramed(sentences[at + length]) &&
    openerOf(sentences[at + length]) === opener &&
    runsOn(sentences[at + length - 1], sentences[at + length])
  ) {
    length += 1;
  }

  return isFramed(sentences[at]) ? sentences.slice(at, at + length) : [];
};

const repeatedOpeners = (sentences: ParsedToken[][]): StagingTell[] => {
  const found: StagingTell[] = [];
  let at = 0;
  while (at < sentences.length) {
    const run = repeatsFrom(sentences, at);
    const first = wordsOf(run[0] ?? [])[0] as ParsedToken | undefined;
    const lastWords = wordsOf(run[run.length - 1] ?? []);
    if (run.length >= SHORTEST_REPEAT && first) {
      found.push(
        spanOf("repeated-opener", first, lastWords[lastWords.length - 1]),
      );
    }

    at += Math.max(run.length, 1);
  }

  return found;
};

const isDescriber = (token: ParsedToken | undefined) =>
  token != null &&
  (token.xpos === "ADJ" ||
    token.xpos === "ADV" ||
    (token.xpos === "VERB" && token.feats.VerbForm === "Part")) &&
  token.feats.PronType == null;

const COORDINATORS = new Set(["and", "or"]);

const isComma = (token: ParsedToken | undefined) => token?.form === ",";

const finalDescriberAt = (tokens: ParsedToken[], at: number) => {
  const afterComma = isComma(tokens[at]) ? at + 1 : at;
  const coordinator = tokens[afterComma] as ParsedToken | undefined;
  return coordinator != null &&
    COORDINATORS.has(formOf(coordinator)) &&
    isDescriber(tokens[afterComma + 1])
    ? afterComma + 1
    : -1;
};

const sameKind = (one: ParsedToken, other: ParsedToken) =>
  (one.xpos === "ADV") === (other.xpos === "ADV");

const triadAt = (tokens: ParsedToken[], at: number): StagingTell[] => {
  const [first, comma, second] = tokens.slice(at, at + 3);
  if (
    !isDescriber(first) ||
    first.xpos === "VERB" ||
    !isComma(comma) ||
    !isDescriber(second) ||
    !sameKind(first, second)
  ) {
    return [];
  }

  const last = finalDescriberAt(tokens, at + 3);
  return last > 0 && sameKind(first, tokens[last])
    ? [spanOf("triad", first, tokens[last])]
    : [];
};

const isListContinued = (tokens: ParsedToken[], at: number) =>
  at >= 2 && isComma(tokens[at - 1]) && isDescriber(tokens[at - 2]);

const triads = (tokens: ParsedToken[]): StagingTell[] =>
  tokens.flatMap((_, at) =>
    isListContinued(tokens, at) ? [] : triadAt(tokens, at),
  );

const SENTENCE_DETECTORS: ((
  tokens: ParsedToken[],
  next: ParsedToken[] | undefined,
) => StagingTell[])[] = [
  vagueActors,
  namedFeelings,
  answeredQuestion,
  stagedExample,
  triads,
];

export default (sentences: ParsedToken[][]): StagingTell[] => [
  ...sentences.flatMap((tokens, at) =>
    SENTENCE_DETECTORS.flatMap((detector) =>
      detector(tokens, sentences[at + 1]),
    ),
  ),
  ...repeatedOpeners(sentences),
];
