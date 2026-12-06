import { fragmentRelatives, type UnmarkedRelative } from "../clauses.js";
import parseToSubtree from "../parse-to-subtree.js";
import { ErrorId, type LintError, type ParsedToken } from "../types/index.js";

const endOf = ({ form, misc: { at } }: ParsedToken) => at + form.length;

const lastWordOfClause = (tokens: ParsedToken[], verb: ParsedToken) =>
  tokens[
    Math.max(
      ...parseToSubtree(tokens, verb.id).filter(
        (id) => tokens[id].xpos !== "PUNCT",
      ),
    )
  ];

const buildError = (
  tokens: ParsedToken[],
  { antecedent, verb }: UnmarkedRelative,
): LintError => ({
  start: antecedent.misc.at,
  end: endOf(lastWordOfClause(tokens, verb)),
  message: `This is a noun with a relative clause and no main verb, so the reader waits for a verb that never comes: "The open-source pieces every product shares." Give the noun a verb of its own ("Every product shares these open-source pieces"), or mark the clause with "that" and attach it to a full sentence.`,
  id: ErrorId.NO_UNMARKED_RELATIVES,
});

export default (sentences: ParsedToken[][]) =>
  sentences.flatMap((tokens) =>
    fragmentRelatives(tokens).map((relative) => buildError(tokens, relative)),
  );
