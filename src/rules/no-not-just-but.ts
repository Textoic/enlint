import parseToSubtree from "../parse-to-subtree.js";
import { ErrorId, type LintError, type ParsedToken } from "../types/index.js";

const MINIMIZERS = new Set(["just", "merely", "only", "simply", "solely"]);

export const notJustButMessage = `"Not just X but Y" builds up a contrast the content does not need: "It is not just a tool, but a way of life." Say both halves plainly: "It is a tool and a way of life."`;

const isMinimizer = ({ lemma, form }: ParsedToken) =>
  MINIMIZERS.has(lemma ?? form.toLowerCase());

const isNegation = ({ lemma, form }: ParsedToken) =>
  lemma === "not" || form.toLowerCase() === "not";

const isNegatedMinimizer = (tokens: ParsedToken[], token: ParsedToken) =>
  isMinimizer(token) &&
  token.head >= 0 &&
  token.misc.children.some((id) => isNegation(tokens[id]));

const butAfter = (tokens: ParsedToken[], minimizer: ParsedToken) =>
  tokens[minimizer.head].misc.children.find(
    (id) => id > minimizer.id && tokens[id].lemma === "but",
  );

const endOfSubtree = (tokens: ParsedToken[], id: number) => {
  const { form, misc } = tokens[Math.max(...parseToSubtree(tokens, id))];
  return misc.at + form.length;
};

const errorsIn = (tokens: ParsedToken[]): LintError[] =>
  tokens
    .filter((token) => isNegatedMinimizer(tokens, token))
    .flatMap((minimizer) => {
      const but = butAfter(tokens, minimizer);
      return but == null
        ? []
        : [
            {
              start: minimizer.misc.at,
              end: endOfSubtree(tokens, but),
              message: notJustButMessage,
              id: ErrorId.NO_NOT_JUST_BUT,
            },
          ];
    });

export default (sentences: ParsedToken[][]) => sentences.flatMap(errorsIn);
