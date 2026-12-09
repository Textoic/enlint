import assert from "node:assert/strict";
import { describe, it } from "node:test";
import lint, { configForPreset } from "../../src/index.js";
import { casesOf, ruleCatalog } from "../../src/catalog.js";
import {
  caseExampleRules,
  fixedBy,
  issueFor,
  readCaseExamples,
} from "../../scripts/case-verify.js";
import nlp from "../nlp.js";

const everyRule = configForPreset("ai");

const issuesIn = (text: string) =>
  lint(nlp(text), everyRule).map(
    ({ id, start, end }) => `${id} on "${text.slice(start, end)}"`,
  );

describe("rule catalog examples", () => {
  ruleCatalog.forEach((rule) => {
    it(`${rule.id} has at least three examples`, () => {
      assert.ok(rule.examples.length >= 3, `${rule.examples.length} examples`);
    });

    rule.examples.forEach(({ text, fixed }) => {
      it(`${rule.id} flags "${text}"`, () => {
        assert.ok(
          lint(nlp(text), everyRule).some(({ id }) => id === rule.id),
          `no ${rule.id} issue`,
        );
      });

      it(`${rule.id} fix of "${text}" is clean`, () => {
        assert.deepEqual(issuesIn(fixed), []);
      });
    });
  });
});

const fixture = await readCaseExamples();

describe("antonym and intensifier entry examples", () => {
  caseExampleRules.forEach((ruleId) => {
    const byKey = fixture[ruleId] ?? {};

    it(`${ruleId} names only entries that exist`, () => {
      const keys = new Set(casesOf(ruleId).map(({ key }) => key));
      assert.deepEqual(
        Object.keys(byKey).filter((key) => !keys.has(key)),
        [],
      );
    });

    Object.entries(byKey).forEach(([key, examples]) => {
      examples.forEach(({ text, fixed }) => {
        it(`${ruleId} "${key}" flags "${text}"`, () => {
          const issue = issueFor(text, ruleId, key);
          assert.ok(issue != null, `no ${ruleId} issue for "${key}"`);
          assert.equal(fixedBy(text, issue), fixed);
        });
      });
    });

    it(`${ruleId} entries without a working sentence`, (context) => {
      const unverified = casesOf(ruleId)
        .filter(({ key }) => (byKey[key] ?? []).length === 0)
        .map(({ label }) => label);
      context.diagnostic(
        `${unverified.length} of ${casesOf(ruleId).length} entries have no sentence that the rule flags: ${unverified.join(", ")}`,
      );
    });
  });
});
