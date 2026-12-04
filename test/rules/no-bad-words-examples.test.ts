import { describe, it } from "node:test";
import { verifyExamples } from "../../scripts/entry-verify.js";
import { entries } from "../../src/rules/no-bad-words.js";
import { assertNoProblems } from "../report.js";
import { wordExamples as fixture } from "../word-examples.js";

describe("no-bad-words examples", () => {
  const byPhrase = new Map(entries.map((entry) => [entry.phrase, entry]));

  it("has an entry for every phrase in the fixture", () => {
    assertNoProblems(
      "examples/word-examples.json names entries that are no longer on the list; remove them or restore the entry:",
      Object.keys(fixture).filter((phrase) => !byPhrase.has(phrase)),
    );
  });

  Object.entries(fixture).forEach(([phrase, examples]) => {
    const entry = byPhrase.get(phrase);
    if (!entry) {
      return;
    }

    it(`${phrase} still matches its examples`, () => {
      assertNoProblems(
        `The entry "${phrase}" no longer does what its examples in examples/word-examples.json say:`,
        verifyExamples(entry, examples, "replay").flatMap(
          ({ example, problems }) =>
            problems.map((problem) => `"${example.text}": ${problem}`),
        ),
      );
    });
  });
});
