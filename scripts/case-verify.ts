import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import lint, { configForPreset } from "../src/index.js";
import { applySuggestion } from "./entry-verify.js";
import parse from "./nlp.js";
import { ErrorId, type LintError } from "../src/types/index.js";

export type CaseExample = { text: string; fixed: string };

export type CaseExamples = Record<string, Record<string, CaseExample[]>>;

export const caseExampleRules = [
  ErrorId.NO_EXPLAINED_ANTONYMS,
  ErrorId.NO_EXPLAINED_INTENSIFIERS,
];

export const caseExamplesPath = fileURLToPath(
  new URL("../examples/case-examples.json", import.meta.url),
);

export const readCaseExamples = async (): Promise<CaseExamples> => {
  try {
    return JSON.parse(await readFile(caseExamplesPath, "utf8")) as CaseExamples;
  } catch {
    return {};
  }
};

export const writeCaseExamples = (examples: CaseExamples) =>
  writeFile(caseExamplesPath, `${JSON.stringify(examples, null, 2)}\n`);

const everyRule = configForPreset("ai");

export const issueFor = (text: string, ruleId: string, key: string) =>
  lint(parse(text), everyRule).find(
    (issue) => issue.id === ruleId && issue.case === key,
  );

const firstReplacement = ({ suggestions }: LintError) => suggestions?.[0];

export const fixedBy = (text: string, issue: LintError) => {
  const replacement = firstReplacement(issue);
  return replacement == null ? undefined : applySuggestion(text, replacement);
};
