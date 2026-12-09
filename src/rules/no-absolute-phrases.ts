import parseToSubtree from "../parse-to-subtree.js";
import { ErrorId, type LintError, type ParsedToken } from "../types/index.js";

const isFloatingParticiple = ({ feats: { VerbForm } }: ParsedToken) =>
  VerbForm === "Part";

const isComma = ({ feats: { PunctType } }: ParsedToken) => PunctType === "Comm";

const isStructuralBoundary = ({ form, feats, xpos }: ParsedToken) =>
  ["Colo", "Semi", "Brck"].includes(feats.PunctType ?? "") ||
  /^[—–]$/u.test(form) ||
  (xpos === "PUNCT" && /^-{2,3}$/u.test(form));

const isBareSubject = (entities: ParsedToken[], subject: ParsedToken) =>
  parseToSubtree(entities, subject.id).every(
    (id) => entities[id].xpos !== "VERB" && !isComma(entities[id]),
  );

const hasOwnSubject = (entities: ParsedToken[], participle: ParsedToken) =>
  participle.misc.children.some(
    (child) =>
      entities[child].xpos === "NOUN" &&
      entities[child].feats.PronType == null &&
      child < participle.id &&
      isBareSubject(entities, entities[child]),
  );

const coordinators = ["and", "but", "or", "nor", "so", "yet"];

const isCoordinator = ({ lemma, form }: ParsedToken) =>
  coordinators.includes(lemma ?? form.toLowerCase());

const absolutePhraseOpeners = ["with", "without"];

const opensAnAbsolutePhrase = ({ lemma, form }: ParsedToken) =>
  absolutePhraseOpeners.includes(lemma ?? form.toLowerCase());

const hasLeadingSubordinator = (
  entities: ParsedToken[],
  participle: ParsedToken,
) =>
  participle.misc.children.some((child) => {
    const marker = entities[child];
    return (
      marker.xpos === "MARK" &&
      child < participle.id &&
      marker.misc.children.length === 0 &&
      !opensAnAbsolutePhrase(marker)
    );
  });

const introducesCoordinatedClause = (
  entities: ParsedToken[],
  participle: ParsedToken,
) =>
  participle.misc.children.some((child) => {
    const marker = entities[child];
    if (marker.xpos !== "MARK" || !isCoordinator(marker)) {
      return false;
    }

    return marker.misc.children.some((grandchild) => {
      const conjunct = entities[grandchild];
      return (
        conjunct.xpos === "VERB" &&
        conjunct.misc.children.some(
          (id) =>
            entities[id].xpos === "NOUN" &&
            entities[id].feats.PronType !== "Rel" &&
            id < conjunct.id,
        )
      );
    });
  });

const countBetween = (
  entities: ParsedToken[],
  from: number,
  to: number,
  matches: (token: ParsedToken) => boolean,
) => entities.slice(from + 1, to + 1).filter(matches).length;

const isEdgeOfClause = (
  entities: ParsedToken[],
  root: ParsedToken,
  participle: ParsedToken,
  subtree: number[],
) => {
  const opening = Math.min(...subtree);
  return !root.misc.children.some((child) => {
    const { id, xpos } = entities[child];
    return (
      child !== participle.id &&
      id < opening &&
      !["PUNCT", "ADV"].includes(xpos)
    );
  });
};

const isQuoted = (entities: ParsedToken[], subtree: number[]) =>
  entities[Math.min(...subtree)].feats.PunctType === "Quot" &&
  entities[Math.max(...subtree)].feats.PunctType === "Quot";

const hasParticipleSiblingCloserToRoot = (
  entities: ParsedToken[],
  root: ParsedToken,
  participle: ParsedToken,
) =>
  root.misc.children.some((child) => {
    const sibling = entities[child];
    return (
      sibling.id < root.id &&
      sibling.id > participle.id &&
      isFloatingParticiple(sibling)
    );
  });

const isFollowedByComma = (entities: ParsedToken[], boundary: number) =>
  isComma(entities[boundary]) ||
  (entities[boundary + 1] != null && isComma(entities[boundary + 1]));

const isAbsoluteInForm = (
  entities: ParsedToken[],
  participle: ParsedToken,
  subtree: number[],
) =>
  hasOwnSubject(entities, participle) &&
  !hasLeadingSubordinator(entities, participle) &&
  !introducesCoordinatedClause(entities, participle) &&
  !isQuoted(entities, subtree);

type Placement = {
  entities: ParsedToken[];
  root: ParsedToken;
  participle: ParsedToken;
  subtree: number[];
};

const leadsTheMainClause = ({
  entities,
  root,
  participle,
  subtree,
}: Placement) => {
  const boundary = Math.max(...subtree);
  return (
    participle.id < root.id &&
    isFollowedByComma(entities, boundary) &&
    countBetween(entities, boundary, root.id, isComma) % 2 === 1 &&
    countBetween(entities, boundary, root.id, isCoordinator) === 0 &&
    countBetween(entities, participle.id, root.id, isStructuralBoundary) ===
      0 &&
    isEdgeOfClause(entities, root, participle, subtree) &&
    !hasParticipleSiblingCloserToRoot(entities, root, participle)
  );
};

const findLeadingAbsolutes = (entities: ParsedToken[], root: ParsedToken) =>
  root.misc.children
    .map((child) => entities[child])
    .filter(isFloatingParticiple)
    .filter((participle) => {
      const subtree = parseToSubtree(entities, participle.id);
      return (
        isAbsoluteInForm(entities, participle, subtree) &&
        leadsTheMainClause({ entities, root, participle, subtree })
      );
    });

const buildError = (entities: ParsedToken[], participle: ParsedToken) => {
  const subtree = parseToSubtree(entities, participle.id);
  const leftMostChild = Math.min(...subtree);
  const rightMostChild = Math.max(...subtree);
  const {
    form: lastWord,
    misc: { at: endOffset },
  } = entities[rightMostChild];
  return {
    start: entities[leftMostChild].misc.at,
    end: endOffset + lastWord.length,
    message: `This absolute phrase makes the reader wait for the main clause: "His hands shaking, he opened the envelope." Give the phrase a verb of its own and join it after the action: "His hands shook as he opened the envelope."`,
    id: ErrorId.NO_ABSOLUTE_PHRASES,
  };
};

const applyRule = (entities: ParsedToken[]) => {
  const root = entities.find(({ head }) => head === -1);
  if (!root || root.xpos !== "VERB" || isFloatingParticiple(root)) {
    return [];
  }

  return findLeadingAbsolutes(entities, root).map((participle) =>
    buildError(entities, participle),
  );
};

export default (sentences: ParsedToken[][]) =>
  sentences.reduce(
    (errors: LintError[], entities) => [...errors, ...applyRule(entities)],
    [],
  );
