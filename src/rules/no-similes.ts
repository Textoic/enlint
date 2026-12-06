import parseToSubtree from "../parse-to-subtree.js";
import { ErrorId, type LintError, type ParsedToken } from "../types/index.js";

const properLikePhrasalVerbHeads = [
  "act",
  "appear",
  "be",
  "feel",
  "look",
  "see",
  "seem",
  "sound",
  "taste",
  "smell",
  "talk",
];

const isClauseBoundary = ({ form, lemma, xpos, feats }: ParsedToken) =>
  ["Colo", "Semi"].includes(feats.PunctType ?? "") ||
  /^[—–]$/u.test(form) ||
  (xpos === "PUNCT" && /^-{2,3}$/u.test(form)) ||
  (xpos === "MARK" && ["and", "but", "or"].includes(lemma ?? ""));

const followsDetachedNominal = (tokens: ParsedToken[], id: number) => {
  const previous = tokens[id - 1];
  return (
    previous?.xpos === "NOUN" &&
    previous.feats.Tense == null &&
    tokens.slice(tokens[id].head + 1, id - 1).some(isClauseBoundary)
  );
};

const isPersonalPronoun = ({ xpos, feats: { PronType } }: ParsedToken) =>
  xpos === "NOUN" && PronType === "Prs";

const objectOf = (tokens: ParsedToken[], like: ParsedToken) =>
  like.misc.children.map((id) => tokens[id]).find(({ id }) => id > like.id);

const isPluralNoun = ({ xpos, feats }: ParsedToken) =>
  xpos === "NOUN" && feats.Number === "Plur" && feats.PronType == null;

const isModified = (tokens: ParsedToken[], noun: ParsedToken) =>
  noun.misc.children.some((id) => id < noun.id && tokens[id].xpos === "ADJ");

const hasAnArticle = (tokens: ParsedToken[], token: ParsedToken) =>
  token.misc.children.some((id) => tokens[id].feats.PronType === "Art");

const introducesAnExample = (tokens: ParsedToken[], like: ParsedToken) => {
  const before = tokens[like.id - 1] as ParsedToken | undefined;
  const object = objectOf(tokens, like);
  return (
    before != null &&
    isPluralNoun(before) &&
    isModified(tokens, before) &&
    object != null &&
    !hasAnArticle(tokens, object)
  );
};

const comparesLiterally = (tokens: ParsedToken[], like: ParsedToken) => {
  const object = objectOf(tokens, like);
  return (
    (object != null && isPersonalPronoun(object)) ||
    introducesAnExample(tokens, like)
  );
};

const applyRule = (tokens: ParsedToken[]) =>
  tokens
    .filter(({ lemma, xpos }) => lemma === "like" && xpos === "MARK")
    .filter((like) => !comparesLiterally(tokens, like))
    .reduce((similes: LintError[], { head, id, misc: { at } }) => {
      if (head < 0) {
        return similes;
      }

      const parent = tokens[head];
      if (parent.xpos === "NOUN" || followsDetachedNominal(tokens, id)) {
        return similes;
      }

      if (parent.lemma && properLikePhrasalVerbHeads.includes(parent.lemma)) {
        return similes;
      }

      const rightMostChild = Math.max(...parseToSubtree(tokens, id));
      const {
        form: lastWord,
        misc: { at: endOffset },
      } = tokens[rightMostChild];
      return [
        ...similes,
        {
          start: at,
          end: endOffset + lastWord.length,
          message: `Avoid similes and metaphors such as "The evening settled like a duvet over bones" or "I landed on the pavement like a sack of unwrapped potatoes".`,
          id: ErrorId.NO_SIMILES,
        },
      ];
    }, []);

export default (sentences: ParsedToken[][]) =>
  sentences.reduce(
    (errors: LintError[], entities) => [...errors, ...applyRule(entities)],
    [],
  );
