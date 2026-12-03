import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { patternsOf } from "../../src/catalog.js";
import lint, { defaults } from "../../src/index.js";
import tells from "../../src/tells.js";
import nlp from "../nlp.js";

const patterns = patternsOf("no-bad-sentence-structures");

const flagsAsStructure = (text: string) =>
  lint(nlp(text), defaults).some(
    ({ id }) => id === "no-bad-sentence-structures",
  );

describe("sentence patterns in the catalog", () => {
  it("lists one pattern per tell and the not-just-but shape", () => {
    assert.equal(new Set(patterns.map(({ key }) => key)).size, 22);
  });

  patterns
    .filter(({ key }) => key !== "not-just-but")
    .forEach(({ key, example }) => {
      it(`${key}: its example is flagged as ${key}`, () => {
        assert.ok(
          tells(nlp(example.text)).some(({ kind }) => kind === key),
          example.text,
        );
      });
    });

  it("not-just-but: its example is flagged", () => {
    const [example] = patterns
      .filter(({ key }) => key === "not-just-but")
      .map(({ example }) => example.text);
    assert.ok(flagsAsStructure(example));
  });

  patterns
    .filter(({ example }) => example.suggestion != null)
    .forEach(({ key, example }) => {
      it(`${key}: its plainer version is not flagged`, () => {
        assert.equal(
          flagsAsStructure(example.suggestion as string),
          false,
          example.suggestion,
        );
      });
    });

  it("other rules have no patterns", () => {
    assert.deepEqual(patternsOf("no-similes"), []);
  });
});
