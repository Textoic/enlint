import { clauseLinks, type ClauseLink } from "../clauses.js";
import { ErrorId, type LintError, type ParsedToken } from "../types/index.js";

export const MAX_CLAUSE_LINKS = 3;

const isWord = ({ xpos }: ParsedToken) => xpos !== "PUNCT";

const endOf = ({ form, misc: { at } }: ParsedToken) => at + form.length;

const named = ({ word, at }: ClauseLink) =>
  word === "" ? `a clause with no marker at "${at.form}"` : `"${word}"`;

const SPLITS_A_SENTENCE = new Set(["Colo", "Semi"]);

const splitsTheSentence = ({ feats: { PunctType } }: ParsedToken) =>
  SPLITS_A_SENTENCE.has(String(PunctType));

const partsOf = (tokens: ParsedToken[]) =>
  tokens
    .reduce(
      (parts: ParsedToken[][], token) =>
        splitsTheSentence(token)
          ? [...parts, []]
          : [...parts.slice(0, -1), [...parts[parts.length - 1], token]],
      [[]],
    )
    .filter((part) => part.some(isWord));

const RELATIVE_WORDS = new Set([
  "that",
  "which",
  "who",
  "whom",
  "whose",
  "where",
  "when",
]);

const isNominal = ({ xpos }: ParsedToken) => xpos === "NOUN" || xpos === "ADJ";

const phraseStartBefore = (tokens: ParsedToken[], link: ParsedToken) => {
  let start = link.id;
  while (start > 0 && isNominal(tokens[start - 1])) {
    start -= 1;
  }

  return start;
};

const isRelativeLink = ({ word }: ClauseLink) => RELATIVE_WORDS.has(word);

const opensAListItem = (tokens: ParsedToken[], { at }: ClauseLink) => {
  const start = phraseStartBefore(tokens, at);
  return (
    start < at.id && start > 0 && tokens[start - 1].feats.PunctType === "Comm"
  );
};

const isParallelToAnEarlierRelative = (
  tokens: ParsedToken[],
  link: ClauseLink,
  earlier: ClauseLink[],
) =>
  isRelativeLink(link) &&
  opensAListItem(tokens, link) &&
  earlier.some(isRelativeLink);

const countedLinks = (tokens: ParsedToken[], links: ClauseLink[]) =>
  links.filter(
    (link, index) =>
      !isParallelToAnEarlierRelative(tokens, link, links.slice(0, index)),
  );

const linksIn = (tokens: ParsedToken[], part: ParsedToken[]) => {
  const first = part[0].id;
  const last = part[part.length - 1].id;
  return countedLinks(
    tokens,
    clauseLinks(tokens).filter(({ at: { id } }) => id >= first && id <= last),
  );
};

const buildError = (part: ParsedToken[], links: ClauseLink[]): LintError => {
  const words = part.filter(isWord);
  return {
    start: words[0].misc.at,
    end: endOf(words[words.length - 1]),
    message: `This sentence joins clauses ${links.length} times: ${links.map(named).join(", ")}. A reader follows ${MAX_CLAUSE_LINKS} joins at most. End the sentence at one of them and start a new one.`,
    id: ErrorId.NO_CONVOLUTED_SENTENCES,
  };
};

const errorsIn = (tokens: ParsedToken[]) =>
  partsOf(tokens)
    .map((part) => ({ part, links: linksIn(tokens, part) }))
    .filter(({ links }) => links.length > MAX_CLAUSE_LINKS)
    .map(({ part, links }) => buildError(part, links));

export default (sentences: ParsedToken[][]) => sentences.flatMap(errorsIn);
