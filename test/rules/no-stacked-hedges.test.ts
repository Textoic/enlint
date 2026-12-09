import assert from "node:assert/strict";
import { describe, it } from "node:test";
import lint from "../../src/index.js";
import nlp from "../nlp.js";

const config = { "no-stacked-hedges": true };

const flagged = (text: string) =>
  lint(nlp(text), config)
    .filter(({ id }) => id === "no-stacked-hedges")
    .map(({ start, end }) => text.slice(start, end));

const stacked = [
  ["Prices might possibly fall next year.", "might possibly fall"],
  ["The rent may perhaps rise again.", "may perhaps rise"],
  ["The data could potentially show a trend.", "could potentially show"],
  [
    "The cuts may possibly suggest that the town could perhaps face a deficit by 2028.",
    "may possibly suggest that the town could perhaps face",
  ],
  [
    "This might potentially indicate that the runway could last only a year.",
    "might potentially indicate that the runway could last",
  ],
  ["It seems that the plan may work.", "seems that the plan may work"],
  ["The results suggest that sales could rise.", "suggest that sales could rise"],
  ["Perhaps the plan might work.", "Perhaps the plan might work"],
] as const;

const single = [
  "Prices might fall next year.",
  "Prices might fall, which would help buyers.",
  "She could swim when she was four.",
  "The results are possibly wrong.",
  "The rent may rise, and it could hurt families.",
  "The figures suggest a slowdown.",
  "He appeared on stage at nine.",
  "",
];

describe("no-stacked-hedges", () => {
  for (const [text, span] of stacked) {
    it(`flags "${span}"`, () => {
      assert.deepEqual(flagged(text), [span]);
    });
  }

  for (const text of single) {
    it(`leaves "${text}" alone`, () => {
      assert.deepEqual(flagged(text), []);
    });
  }
});
