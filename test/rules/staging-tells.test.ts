import assert from "node:assert/strict";
import { describe, it } from "node:test";
import lint, { configForPreset } from "../../src/index.js";
import stagingTells from "../../src/staging-tells.js";
import nlp from "../nlp.js";

const found = (text: string) =>
  stagingTells(nlp(text)).map(
    ({ kind, start, end }) => `${kind}: ${text.slice(start, end)}`,
  );

const cases: Record<string, { finds: [string, string[]][]; leaves: string[] }> =
  {
    "vague-actor": {
      finds: [
        ["Somebody decided the rules were fine.", ["vague-actor: Somebody"]],
        ["Someone always pays for it.", ["vague-actor: Someone"]],
      ],
      leaves: [
        "Nobody complains about it.",
        "I gave it to someone.",
        '"Someone took it," she said.',
      ],
    },
    "named-feeling": {
      finds: [
        [
          "A wave of relief washed over her.",
          ["named-feeling: wave of relief"],
        ],
        ["Relief washed over her.", ["named-feeling: Relief washed"]],
        ["She felt a deep guilt.", ["named-feeling: felt a deep guilt"]],
        ["He felt a pang of fear.", ["named-feeling: pang of fear"]],
      ],
      leaves: [
        "She felt guilty.",
        "A wave of water hit the boat.",
        "The relief fund paid out.",
      ],
    },
    "answered-question": {
      finds: [
        ["The result? Chaos.", ["answered-question: The result? Chaos"]],
        [
          "Why does it matter? Because nobody reads past the first line.",
          [
            "answered-question: Why does it matter? Because nobody reads past the first line",
          ],
        ],
      ],
      leaves: [
        "I looked at it. Was it blue? I walked away.",
        "What did she want? She wanted the money back and an apology.",
        "The result?\n\nChaos.",
        "Q: Is it free? A: Yes.",
        "Did you call? No.",
        "Is it done? Yes.",
      ],
    },
    "staged-example": {
      finds: [
        [
          "Consider the humble spreadsheet.",
          ["staged-example: Consider the humble spreadsheet"],
        ],
        [
          "Imagine a world without email.",
          ["staged-example: Imagine a world without email"],
        ],
        ["Take Rome, for example.", ["staged-example: Take Rome, for example"]],
      ],
      leaves: [
        "Take the bus to work.",
        "We considered the spreadsheet.",
        "Picture quality matters less than price.",
        "Consider the alternatives before you buy.",
        "Imagine that.",
        "Imagine there's no heaven.",
        "TAKE the bus, for example.",
        "Take the bus, for examples of routes.",
      ],
    },
    "repeated-opener": {
      finds: [
        [
          "Ask it for a plan and wait. Ask it for a list of names. Ask it for a joke about cats.",
          [
            "repeated-opener: Ask it for a plan and wait. Ask it for a list of names. Ask it for a joke about cats",
          ],
        ],
        [
          "No meetings on Friday. No calls after six in the evening. No email on the weekend at all.",
          [
            "repeated-opener: No meetings on Friday. No calls after six in the evening. No email on the weekend at all",
          ],
        ],
      ],
      leaves: [
        "Ask it for a plan. Ask it for a list. Then stop.",
        "Thank you! Thank you! Thank you!",
        "Ask it for a plan.\n\nAsk it for a list.\n\nAsk it for a joke.",
      ],
    },
    triad: {
      finds: [
        [
          "It was clear, concise, and compelling.",
          ["triad: clear, concise, and compelling"],
        ],
        [
          "He spoke slowly, quietly and carefully.",
          ["triad: slowly, quietly and carefully"],
        ],
      ],
      leaves: [
        "We bought apples, pears and plums.",
        "It was big and red.",
        "It was big, red",
        "It was big, red,",
      ],
    },
  };

Object.entries(cases).forEach(([kind, { finds, leaves }]) => {
  describe(`staging tells: ${kind}`, () => {
    finds.forEach(([text, expected]) => {
      it(`finds "${text}"`, () => {
        assert.deepEqual(found(text), expected);
      });
    });

    leaves.forEach((text) => {
      it(`leaves "${text}" alone`, () => {
        assert.deepEqual(
          found(text).filter((match) => match.startsWith(kind)),
          [],
        );
      });
    });
  });
});

describe("staging tells reach the linter", () => {
  it("reports each kind under its own rule", () => {
    const text = "Consider the humble spreadsheet.";
    const errors = lint(nlp(text), configForPreset("ai")).filter(
      ({ id }) => id === "no-staged-examples",
    );
    assert.equal(errors.length, 1);
    assert.match(errors[0].message, /stages an example/u);
  });
});
