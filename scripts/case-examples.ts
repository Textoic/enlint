import { casesOf, type RuleCase } from "../src/catalog.js";
import {
  caseExampleRules,
  fixedBy,
  issueFor,
  readCaseExamples,
  writeCaseExamples,
  type CaseExample,
  type CaseExamples,
} from "./case-verify.js";
import { introducedArtifacts } from "./entry-verify.js";
import ask, { modelName, type JsonSchema } from "./ollama.js";
import { ErrorId } from "../src/types/index.js";

const schema: JsonSchema = {
  type: "object",
  properties: {
    sentences: { type: "array", items: { type: "string" }, minItems: 3 },
  },
  required: ["sentences"],
};

const shapes: Record<string, (entry: RuleCase) => string> = {
  [ErrorId.NO_EXPLAINED_ANTONYMS]: ({ key }) =>
    `"${key}" negated with "not" or "n't", as in "not ${key}", "did not ${key}" or "isn't ${key}" (whichever fits the word)`,
  [ErrorId.NO_EXPLAINED_INTENSIFIERS]: ({ key }) =>
    `"${key}" intensified with "very" or "really", as in "very ${key}"`,
};

const system = `You write example sentences for an English style checker. Each sentence must contain the expression you are given, used naturally and in its ordinary sense.

Rules:
- Write prose somebody might publish: a news line, a review, a story, an email. No placeholder names, no sentences about writing or grammar.
- Vary the subject and the tense from one sentence to the next.
- Keep each sentence short: one or two clauses, under twenty words.
- Write the expression with the words right next to each other: "not legal", never "not entirely legal".`;

const ask3 = async (ruleId: string, entry: RuleCase) =>
  (
    await ask<{ sentences: string[] }>(
      [
        { role: "system", content: system },
        {
          role: "user",
          content: `Expression: ${shapes[ruleId](entry)}.\nWrite 3 sentences.`,
        },
      ],
      schema,
      { temperature: 0.7 },
    )
  ).sentences;

const verified = (ruleId: string, key: string) => (text: string) => {
  const issue = issueFor(text, ruleId, key);
  const fixed = issue == null ? undefined : fixedBy(text, issue);
  return fixed == null || introducedArtifacts(text, fixed).length > 0
    ? []
    : [{ text, fixed }];
};

const wanted = 2;
const attempts = 3;

const inSequence = <T>(items: T[], step: (item: T) => Promise<void>) =>
  items.reduce(
    (previous: Promise<void>, item) => previous.then(() => step(item)),
    Promise.resolve(),
  );

const rounds = Array.from({ length: attempts }, (_, round) => round);

const stillVerified = (ruleId: string, key: string, stored: CaseExample[]) =>
  stored.filter(
    ({ text, fixed }) => verified(ruleId, key)(text)[0]?.fixed === fixed,
  );

const examplesFor = async (
  ruleId: string,
  entry: RuleCase,
  kept: CaseExample[],
) => {
  const found: CaseExample[] = [...kept];
  await inSequence(rounds, async () => {
    if (found.length >= wanted) {
      return;
    }

    const sentences = await ask3(ruleId, entry);
    found.push(...sentences.flatMap(verified(ruleId, entry.key)));
  });
  return found.slice(0, wanted);
};

const keptFor = (
  examples: CaseExamples,
  ruleId: string,
  { key }: RuleCase,
  force: boolean,
) => (force ? [] : stillVerified(ruleId, key, examples[ruleId]?.[key] ?? []));

const missingIn = (examples: CaseExamples, ruleId: string, force: boolean) =>
  casesOf(ruleId).filter(
    (entry) => keptFor(examples, ruleId, entry, force).length < wanted,
  );

const generateRule = async (
  examples: CaseExamples,
  ruleId: string,
  force: boolean,
) => {
  const todo = missingIn(examples, ruleId, force);
  console.log(`${ruleId}: ${todo.length} entries to write with ${modelName}`);
  await inSequence(todo, async (entry) => {
    const found = await examplesFor(
      ruleId,
      entry,
      keptFor(examples, ruleId, entry, force),
    );
    examples[ruleId] = { ...examples[ruleId], [entry.key]: found };
    await writeCaseExamples(examples);
    console.log(`  ${entry.label}: ${found.length}`);
  });
};

const force = process.argv.includes("--force");
const onlyRules = process.argv
  .filter((argument) => argument.startsWith("--rule="))
  .map((argument) => argument.slice("--rule=".length));
const chosenRules = caseExampleRules.filter(
  (ruleId) => onlyRules.length === 0 || onlyRules.includes(ruleId),
);
const examples = await readCaseExamples();
await inSequence(chosenRules, (ruleId) =>
  generateRule(examples, ruleId, force),
);
