import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as cssWhat from "css-what";
import lint from "../../src/index.js";
import { caseFrom } from "../case-from.js";
import nlp from "../nlp.js";
import { containments } from "../../scripts/entry-index.js";
import { attributes, eachAttribute, run } from "../../scripts/entry-verify.js";
import { entries, lookupKey } from "../../src/rules/no-bad-words.js";
import type { LintError } from "../../src/types/index.js";
import { assertNoProblems } from "../report.js";
import { wordExamples } from "../word-examples.js";

const tests = [
  ["", [], "an empty string"],
  ["it's there", [], "nothing on the list"],
  [
    "unfortunately, they are few and far between",
    [
      {
        id: "no-bad-words",
        start: 24,
        end: 43,
        suggestions: [{ range: [24, 43], text: "scarce" }],
      },
    ],
    "a cliche",
  ],
  [
    "utilize this tool",
    [
      {
        id: "no-bad-words",
        start: 0,
        end: 7,
        suggestions: [{ range: [0, 7], text: "use" }],
      },
    ],
    "an inelegant variation",
  ],
  [
    "In my opinion, the policy will fail",
    [
      {
        id: "no-bad-words",
        start: 0,
        end: 13,
        suggestions: [{ range: [0, 18], text: "The" }],
      },
    ],
    "an empty phrase, which is deleted rather than replaced",
  ],
  [
    "the fact that he left",
    [{ id: "no-bad-words", start: 0, end: 13 }],
    "an empty phrase whose entry gives advice instead of a replacement",
  ],
  [
    "At this point in time, we have no plans to hire.",
    [
      {
        id: "no-bad-words",
        start: 0,
        end: 21,
        suggestions: [{ range: [0, 21], text: "now" }],
      },
    ],
    "the broad 'at a point in time' leaves the replacement for 'this' in place",
  ],
  [
    "From the point of view of the users, the change is welcome.",
    [{ id: "no-bad-words", start: 0, end: 25 }],
    "the advice for 'from the point of view of' wins over deleting the shorter phrase",
  ],
] as [text: string, errors: LintError[], name: string][];

describe("no-bad-words", () => {
  tests.forEach(([text, expected, name]) => {
    it(name, () => {
      const actual = lint(nlp(text));
      assert.deepEqual(
        actual,
        expected.map((error, i) => ({
          ...error,
          message: actual[i]?.message,
          ...caseFrom(actual[i]),
        })),
      );
    });
  });
});

describe("no-bad-words entries", () => {
  it("is sorted by lookup key, so the list can be scanned by eye", () => {
    const keys = entries.map(({ phrase }) => lookupKey(phrase));
    const sorted = [...keys].sort((a, b) => a.localeCompare(b, "en"));
    const firstUnsorted = keys.findIndex((key, i) => key !== sorted[i]);
    assert.equal(
      firstUnsorted,
      -1,
      firstUnsorted === -1
        ? ""
        : `"${keys[firstUnsorted]}" is out of order; expected "${sorted[firstUnsorted]}"`,
    );
  });

  it("has no duplicate phrases", () => {
    const seen = new Set<string>();
    const duplicates = entries
      .map(({ phrase }) => phrase)
      .filter((phrase) =>
        seen.has(phrase) ? true : (seen.add(phrase), false),
      );
    assert.deepEqual(duplicates, []);
  });

  it("lets a longer entry win over a shorter one inside it", () => {
    const overlaps = (a: LintError, b: LintError) =>
      a.start < b.end && b.start < a.end;
    const clashes = containments().flatMap(({ broad, narrow }) =>
      (wordExamples[narrow.phrase] ?? [])
        .filter(({ text }) => run(narrow, text).length > 0)
        .flatMap(({ text }) => {
          const [own] = run(narrow, text);
          const flagged = lint(nlp(text)).filter(
            (problem) =>
              problem.id === "no-bad-words" && overlaps(problem, own),
          );
          const shown = flagged.map((problem) => problem.case);
          return shown.includes(narrow.phrase) && !shown.includes(broad.phrase)
            ? []
            : [
                `"${text}": expected only "${narrow.phrase}", got ${shown.map((name) => `"${name}"`).join(" and ") || "nothing"}`,
              ];
        }),
    );
    assertNoProblems(
      "A shorter entry also fires inside a longer one, or hides it. Make the shorter selector skip the longer phrase (for example with :not(:has(...))):",
      clashes,
    );
  });

  it("writes every suggestion directive as :inflect(word)", () => {
    const malformed = /(?<!:)inflect\(|:(?!inflect\()[a-z-]+\(/iu;
    assertNoProblems(
      "These suggestions hold a directive the linter does not expand, so it would land in the text as written:",
      entries.flatMap(({ phrase, suggestions = [] }) =>
        suggestions
          .filter((suggestion) => malformed.test(suggestion))
          .map((suggestion) => `"${phrase}": "${suggestion}"`),
      ),
    );
  });

  it("gives every entry a replacement or a message", () => {
    const silent = entries.filter(
      ({ suggestions, message, category }) =>
        !suggestions && !message && !category,
    );
    assert.deepEqual(silent, []);
  });

  it("only selects on attributes the input contract defines", () => {
    const problems: string[] = [];
    entries.forEach(({ phrase, selector }) =>
      eachAttribute(cssWhat.parse(selector), (name, value) => {
        if (!(name in attributes)) {
          problems.push(`${phrase}: unknown attribute [${name}]`);
          return;
        }

        const allowed = attributes[name];
        if (allowed != null && !allowed.includes(value)) {
          problems.push(
            `${phrase}: [${name}=${value}] is not one of ${allowed.join(", ")}`,
          );
        }
      }),
    );
    assert.deepEqual(problems, []);
  });
});
