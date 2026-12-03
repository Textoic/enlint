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

export const assertSameItems = (
  found: readonly string[],
  expected: readonly string[],
  headings: { missing: string; unexpected: string },
) => {
  const missing = expected.filter((item) => !found.includes(item));
  const unexpected = found.filter((item) => !expected.includes(item));
  const report = [
    ...bulleted(headings.missing, missing),
    ...bulleted(headings.unexpected, unexpected),
  ];
  if (report.length > 0) {
    assert.fail(report.join("\n"));
  }
};
