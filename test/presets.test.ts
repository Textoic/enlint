import assert from "node:assert/strict";
import { describe, it } from "node:test";
import lint, {
  configForPreset,
  defaults,
  dialectErrorCounts,
  ErrorId,
  preferredDialect,
  presetSeverity,
  removedRuleIds,
  replacedRuleIds,
  ruleDefaults,
} from "../src/index.js";
import { ruleCatalog } from "../src/catalog.js";
import nlp from "./nlp.js";

const offForHumans = [
  ErrorId.NO_ABSOLUTE_PHRASES,
  ErrorId.NO_NEGATED_CONTRASTS,
  ErrorId.NO_SIMILES,
  ErrorId.NO_UNMARKED_RELATIVES,
  ...replacedRuleIds["no-bad-sentence-structures"],
];

describe("presets", () => {
  it("gives every rule a category and a severity in both presets", () => {
    Object.values(ErrorId).forEach((id) => {
      assert.ok(ruleDefaults[id], id);
    });
  });

  it("keeps the AI-mannerism rules off for human writing and on for AI editing", () => {
    offForHumans.forEach((id) => {
      assert.equal(presetSeverity("human", id), "off", id);
      assert.notEqual(presetSeverity("ai", id), "off", id);
    });
  });

  it("turns on every other rule in both presets", () => {
    Object.values(ErrorId)
      .filter((id) => !offForHumans.includes(id))
      .forEach((id) => {
        assert.notEqual(presetSeverity("human", id), "off", id);
        assert.equal(presetSeverity("human", id), presetSeverity("ai", id));
      });
  });

  it("uses the human preset as the default config", () => {
    assert.deepEqual(defaults, configForPreset("human"));
  });

  it("splits the old sentence-structure rule into one rule per pattern", () => {
    const split = replacedRuleIds["no-bad-sentence-structures"];
    assert.equal(split.length, 11);
    split.forEach((id) => {
      assert.ok(Object.values(ErrorId).includes(id), id);
    });
  });

  it("maps each rule moved to the style guide to no rule", () => {
    removedRuleIds.forEach((id) => {
      assert.deepEqual(replacedRuleIds[id], [], id);
      assert.ok(!Object.values<string>(ErrorId).includes(id), id);
    });
  });

  it("lists every rule in the catalog with its category", () => {
    assert.equal(ruleCatalog.length, Object.values(ErrorId).length);
    ruleCatalog.forEach(({ id, category, enabledByDefault, severity }) => {
      assert.ok(["structure", "words"].includes(category), id);
      assert.equal(enabledByDefault, severity.human !== "off", id);
    });
  });

  it("reports a pattern only under the AI preset", () => {
    const text = "Consider the humble spreadsheet.";
    const staged = (config: typeof defaults) =>
      lint(nlp(text), config).filter(
        ({ id }) => id === ErrorId.NO_STAGED_EXAMPLES,
      );
    assert.equal(staged(defaults).length, 0);
    assert.equal(staged(configForPreset("ai")).length, 1);
  });
});

describe("the dialect that fits a text", () => {
  it("picks British English for British spellings", () => {
    assert.equal(
      preferredDialect(nlp("The colour of the theatre faded.")),
      "en-GB",
    );
  });

  it("picks American English for American spellings", () => {
    assert.equal(
      preferredDialect(nlp("The color of the theater faded.")),
      "en-US",
    );
  });

  it("falls back to American English when nothing tells them apart", () => {
    assert.equal(preferredDialect(nlp("The cat sat on the mat.")), "en-US");
  });

  it("counts the errors under each dialect", () => {
    const counts = dialectErrorCounts(nlp("The colour faded."));
    assert.deepEqual(
      counts.map(({ locale }) => locale),
      ["en-US", "en-GB", "en-CA", "en-AU"],
    );
    assert.equal(counts.find(({ locale }) => locale === "en-GB")?.errors, 0);
  });
});
