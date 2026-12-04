import assert from "node:assert/strict";

const bulleted = (heading: string, lines: readonly string[]) =>
  lines.length === 0 ? [] : [heading, ...lines.map((line) => `  - ${line}`)];

export const assertNoProblems = (
  heading: string,
  problems: readonly string[],
) => {
  if (problems.length > 0) {
    assert.fail(bulleted(heading, problems).join("\n"));
  }
};
