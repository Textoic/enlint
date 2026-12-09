import { ErrorId, type LintError, type ParsedToken } from "../types/index.js";

export const hedgingModals = new Set(["may", "might", "could"]);

export const hedgingAdverbs = new Set([
  "apparently",
  "arguably",
  "conceivably",
  "maybe",
  "perhaps",
  "possibly",
  "potentially",
  "presumably",
  "probably",
  "seemingly",
  "supposedly",
]);

export const hedgingVerbs = new Set([
  "appear",
  "indicate",
  "seem",
  "suggest",
  "tend",
]);

export const stackedHedgesMessage = `Two hedges on one claim, as in "prices might possibly fall", make the writer sound unsure of everything. Keep the one hedge the claim needs: "Prices might fall."`;

const wordOf = ({ lemma, form }: ParsedToken) =>
  (lemma ?? form).toLowerCase();

const isVerb = ({ xpos }: ParsedToken) => xpos === "VERB";

const isHedgingModal = (token: ParsedToken) =>
  isVerb(token) && hedgingModals.has(token.form.toLowerCase());

const isHedgingAdverb = (token: ParsedToken) =>
  token.xpos === "ADV" && hedgingAdverbs.has(token.form.toLowerCase());

const isHedgingVerb = (token: ParsedToken) =>
  isVerb(token) && hedgingVerbs.has(wordOf(token));

const childrenOf = (tokens: ParsedToken[], token: ParsedToken) =>
  token.misc.children.map((id) => tokens[id]);

const onlyAdverbsBetween = (
  tokens: ParsedToken[],
  from: number,
  to: number,
) => tokens.slice(from + 1, to).every(({ xpos }) => xpos === "ADV");

const mainVerbOf = (tokens: ParsedToken[], verb: ParsedToken) =>
  childrenOf(tokens, verb).find(
    (child) =>
      isVerb(child) &&
      child.id > verb.id &&
      onlyAdverbsBetween(tokens, verb.id, child.id),
  );

const verbGroupFrom = (tokens: ParsedToken[], head: ParsedToken) => {
  const main = mainVerbOf(tokens, head);
  return main == null ? [head] : [head, main];
};

const hedgesOn = (tokens: ParsedToken[], group: ParsedToken[]) => [
  ...group.filter((verb) => isHedgingModal(verb) || isHedgingVerb(verb)),
  ...group.flatMap((verb) => childrenOf(tokens, verb).filter(isHedgingAdverb)),
];

const isComplementizer = ({ form, xpos }: ParsedToken) =>
  xpos === "MARK" && form.toLowerCase() === "that";

const complementHeadOf = (tokens: ParsedToken[], verb: ParsedToken) =>
  childrenOf(tokens, verb)
    .filter(isComplementizer)
    .flatMap((that) => childrenOf(tokens, that).filter(isVerb))
    .at(0);

const complementGroupOf = (tokens: ParsedToken[], group: ParsedToken[]) => {
  const hedgingVerb = group.find(isHedgingVerb);
  const head =
    hedgingVerb == null ? undefined : complementHeadOf(tokens, hedgingVerb);
  return head == null ? [] : verbGroupFrom(tokens, head);
};

const endOf = ({ misc: { at }, form }: ParsedToken) => at + form.length;

const isGroupHead = (tokens: ParsedToken[], token: ParsedToken) =>
  isVerb(token) &&
  !(token.head >= 0 && mainVerbOf(tokens, tokens[token.head]) === token);

const claimOf = (tokens: ParsedToken[], head: ParsedToken) => {
  const group = verbGroupFrom(tokens, head);
  const complement = complementGroupOf(tokens, group);
  const words = [...group, ...complement];
  return {
    hedges: [...hedgesOn(tokens, group), ...hedgesOn(tokens, complement)],
    words,
  };
};

const errorFor = ({
  hedges,
  words,
}: {
  hedges: ParsedToken[];
  words: ParsedToken[];
}): LintError => {
  const spanned = [...hedges, ...words];
  return {
    start: Math.min(...hedges.map(({ misc: { at } }) => at)),
    end: Math.max(...spanned.map(endOf)),
    message: stackedHedgesMessage,
    id: ErrorId.NO_STACKED_HEDGES,
  };
};

const isInsideAnother = (claims: LintError[]) => (claim: LintError) =>
  !claims.some(
    (other) =>
      other !== claim &&
      other.start <= claim.start &&
      other.end >= claim.end &&
      other.end - other.start > claim.end - claim.start,
  );

const errorsIn = (tokens: ParsedToken[]): LintError[] => {
  const claims = tokens
    .filter((token) => isGroupHead(tokens, token))
    .map((head) => claimOf(tokens, head))
    .filter(({ hedges }) => new Set(hedges).size >= 2)
    .map(errorFor);
  return claims.filter(isInsideAnother(claims));
};

export default (sentences: ParsedToken[][]) => sentences.flatMap(errorsIn);
