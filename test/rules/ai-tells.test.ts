import assert from "node:assert/strict";
import { describe, it } from "node:test";
import lint, { configForPreset, defaults } from "../../src/index.js";
import tells from "../../src/tells.js";
import nlp from "../nlp.js";
import rulesAlone from "../rules-alone-nlp.js";

const kindsIn = (text: string) => tells(nlp(text)).map(({ kind }) => kind);

const spansIn = (text: string) =>
  tells(nlp(text)).map(({ start, end }) => text.slice(start, end));

const flagged = (text: string, id: string) =>
  lint(nlp(text), configForPreset("ai"))
    .filter((error) => error.id === id)
    .map(({ start, end }) => text.slice(start, end));

describe("tells: an idea announced and praised", () => {
  (
    [
      ["There's one more effect, and it's the one I like best.", ["teaser"]],
      ["And here's the thing nobody tells you.", ["teaser"]],
      ["The best part is the price.", ["teaser"]],
    ] as const
  ).forEach(([text, kinds]) => {
    it(`finds "${text}"`, () => {
      assert.deepEqual(kindsIn(text), kinds);
    });
  });

  it("leaves a plain count alone", () => {
    assert.deepEqual(kindsIn("I ate one more apple and left."), []);
  });
});

describe("tells: a tail that comments on its own sentence", () => {
  it("finds it and reports the tail only", () => {
    const text =
      "A small cheque in the right year outgrows a fat one, which is the bit a page buries in a chart.";
    assert.deepEqual(kindsIn(text), ["which-tail"]);
    assert.deepEqual(spansIn(text), [
      ", which is the bit a page buries in a chart",
    ]);
  });

  it("leaves a which that describes a noun alone", () => {
    assert.deepEqual(kindsIn("He sold the car, which had never run well."), []);
  });
});

describe("tells: figures given too exactly", () => {
  it("finds the arithmetic once and the long decimal", () => {
    const text = "Thirty years is 3.869 times 1.967, near 7.61, or 14.9744.";
    assert.deepEqual(spansIn(text), ["3.869 times 1.967", "14.9744"]);
  });

  it("leaves a rounded figure alone", () => {
    assert.deepEqual(kindsIn("It grows by 1.07 each year, to 7.61."), []);
  });
});

describe("no-unmarked-relatives reports the tagline", () => {
  it("flags the tagline", () => {
    assert.deepEqual(
      flagged(
        "The open-source pieces every product shares.",
        "no-unmarked-relatives",
      ),
      ["pieces every product shares"],
    );
  });
});

describe("no-negated-contrasts: a bare tail", () => {
  it("flags a noun phrase negated after a comma", () => {
    assert.deepEqual(
      flagged(
        "Ransomware is the real threat, not a bored data centre in Oregon.",
        "no-negated-contrasts",
      ),
      [", not a bored data centre in Oregon"],
    );
  });

  [
    "I asked him, not that it mattered.",
    "She left early, not because she was tired.",
    "He came, but not to see me.",
  ].forEach((text) => {
    it(`leaves "${text}" alone`, () => {
      assert.deepEqual(flagged(text, "no-negated-contrasts"), []);
    });
  });
});

describe("no-bad-words: the new entries", () => {
  it("leaves a plane that lands alone", () => {
    assert.deepEqual(
      flagged("The plane lands at Heathrow tonight.", "no-bad-words"),
      [],
    );
  });

  it("flags the pitch", () => {
    assert.deepEqual(
      flagged("But the answer is simpler than you think.", "no-bad-words"),
      ["than you think"],
    );
  });
});

const providers = [
  ["the rules alone", rulesAlone],
  ["the trained parser", nlp],
] as const;

const BEAT = "beat (comparison)";

const wordTells = new Set(["beat-comparison", "can-cannot"]);

const found = (text: string, parse: typeof nlp) =>
  tells(parse(text))
    .filter(({ kind }) => wordTells.has(kind))
    .map(({ kind, start, end }) => [kind, text.slice(start, end)] as const);

const listed = (text: string, parse: typeof nlp, phrase: string) =>
  lint(parse(text), defaults)
    .filter((error) => error.id === "no-bad-words" && error.case === phrase)
    .map(({ start, end }) => text.slice(start, end));

const reported = (text: string, parse: typeof nlp, phrase: string) =>
  listed(text, parse, phrase);

providers.forEach(([provider, parse]) => {
  describe(`no-bad-words: "beats" for a comparison, under ${provider}`, () => {
    (
      [
        ['The year "the $200" begins beats its size.', "beats"],
        ["But how can 10 years beat 30?", "beat"],
        ["That is why the year beats the amount.", "beats"],
        ["Nothing beats a warm bath.", "beats"],
        ["Ten years of patience will beat any clever trick.", "beat"],
        ["Starting at 25 beats starting at 35.", "beats"],
        ["An early start does beat a bigger deposit.", "beat"],
        ["It beats the alternative.", "beats"],
      ] as const
    ).forEach(([text, word]) => {
      it(`lists "${text}"`, () => {
        assert.deepEqual(listed(text, parse, BEAT), [word]);
        assert.deepEqual(found(text, parse), []);
      });
    });

    it("reports a comparison the parser reads as a noun, once", () => {
      assert.deepEqual(
        reported("Starting early beats saving more.", parse, BEAT),
        ["beats"],
      );
    });

    [
      "He beat me at chess.",
      "She beats the eggs with a fork.",
      "Beat the eggs until stiff.",
      "The Lakers beat the Celtics last night.",
      "My heart beats a little faster when I run.",
      "The song has 120 beats per minute.",
      "He walked his beat every night.",
      "You can't beat a free lunch.",
      "The police beat the protesters.",
      "The team will try to beat the record.",
      "The man beats his dog.",
      "That beats me.",
      "The general will beat a retreat.",
      "The cook beats the eggs with a fork.",
      "Rain beats against the window.",
      "The sun beats down on the roof.",
    ].forEach((text) => {
      it(`leaves "${text}" alone`, () => {
        assert.deepEqual(reported(text, parse, BEAT), []);
      });
    });
  });

  describe(`tells: a can set against a can't, under ${provider}`, () => {
    [
      "Money can buy a bigger contribution. It can't buy back last year.",
      "But you can increase a payment later; you can’t issue yourself ten extra years.",
      "The amount can be fixed later. The start date can't.",
      "Your first pay cheque buys something your later pay cheques can't buy.",
      "The amount can be fixed later, but the start date cannot.",
      "Money can buy a bigger contribution. It can never buy back last year.",
      "You can earn more money but you can't earn more time.",
    ].forEach((text) => {
      it(`finds "${text}" once, from its first word to its last`, () => {
        assert.deepEqual(found(text, parse), [
          ["can-cannot", text.slice(0, -1)],
        ]);
      });
    });

    [
      "I can't swim.",
      "You can install it with npm. It can't run on Windows yet.",
      "The parser can read Markdown. If the file is very large, the editor can't open it at all.",
      "He can't come tonight. She can come tomorrow.",
      "We can't know what the court will decide.",
      "A can of beans sat on the shelf. It can't have been there long.",
      "Can you come on Friday? I can't.",
      "He asked if I can come. I can't.",
      '"I can do it," he said. "You can\'t," she replied.',
      "I opened the can. I can't.",
      "I need to sleep and I can't sleep.",
      "She asked me to stay but I can't stay.",
      "You can say that you can't come.",
      "You can tell them you can't attend.",
      "You can go.\n* You can't stay.",
      "The tool can export a PDF.\n\n## Limits\n\nIt can't export Word files.",
      "- You can pay by card.\n- You can't pay by cheque.",
      "The amount can be fixed later.\n\nThe start date can't.",
    ].forEach((text) => {
      it(`leaves ${JSON.stringify(text)} alone`, () => {
        assert.deepEqual(found(text, parse), []);
      });
    });
  });
});

describe("tells: two in one passage", () => {
  it("lists the comparison and finds the tail in the same sentence", () => {
    const text =
      "A small cheque in the right year beats a fat one, which is the bit a page buries in a chart.";
    assert.deepEqual(kindsIn(text), ["which-tail"]);
    assert.deepEqual(listed(text, nlp, BEAT), ["beats"]);
  });

  it("reports a can and a can't once when a second can't follows", () => {
    const text = "I can swim but I can't dive. I can't fly.";
    assert.deepEqual(found(text, nlp), [
      ["can-cannot", "I can swim but I can't dive"],
    ]);
  });
});

describe("the two reports together", () => {
  it("lists the comparison and flags the can and can't", () => {
    const text =
      "That is why the year beats the amount. It matters. The amount can be fixed later. The start date can't.";
    assert.deepEqual(flagged(text, "no-bad-words"), ["beats"]);
    assert.deepEqual(kindsIn(text), ["can-cannot"]);
  });
});

describe("tells: two short sentences on one mould", () => {
  [
    "A painter learns paint. A sculptor learns stone.",
    "Dickens knew how to start a book. Tolstoy knew how to end one.",
    "A joiner works with wood. A potter works with clay.",
  ].forEach((text) => {
    it(`finds "${text}"`, () => {
      assert.deepEqual(kindsIn(text), ["parallel-pair"]);
      assert.deepEqual(spansIn(text), [text.slice(0, -1)]);
    });
  });

  [
    "I went home. The rain had stopped by then.",
    "He crushed my army. He murdered my friends.",
    "I opened the door. I opened the window.",
    "We ran the first test. We ran the second test.",
    "Run the tests. Run the linter.",
    "The cat sat on the mat. The dog sat beside it.",
    "The raven shrugged his shoulders. The man came closer.",
    'A painter learns paint. "A sculptor learns stone," she said.',
    "A painter learns paint over many slow years in a cold studio. A sculptor learns stone.",
  ].forEach((text) => {
    it(`leaves "${text}" alone`, () => {
      assert.deepEqual(kindsIn(text), []);
    });
  });
});

describe("tells: a reason tagged with hindsight", () => {
  [
    "There was no rule that she could have broken, because she never had one to begin with.",
    "There was no rule that she could have broken because she didn't have one to start with.",
    "Nobody ever decided what the piece was supposed to do in the first place.",
  ].forEach((text) => {
    it(`finds "${text}"`, () => {
      assert.ok(kindsIn(text).includes("hindsight-closer"));
    });
  });

  [
    "In the first place we went, the food was cold.",
    "To begin with, read the manual.",
    "Flour is what you need to start with.",
    'She said "you were racist in the first place."',
  ].forEach((text) => {
    it(`leaves "${text}" alone`, () => {
      assert.ok(!kindsIn(text).includes("hindsight-closer"));
    });
  });
});

describe("no-bad-words: carry weight", () => {
  it("no longer offers a word the list reports", () => {
    const [error] = lint(nlp("His opinion carries weight here."), defaults);
    assert.deepEqual(
      error.suggestions?.map(({ text }) => text),
      ["counts"],
    );
  });
});

providers.forEach(([provider, parse]) => {
  describe(`no-bad-words: "strip away" and "shared understanding", under ${provider}`, () => {
    (
      [
        ["The edit strips away everything the reader liked.", "strips away"],
        [
          "Strip the rhyme away and you are reading prose.",
          "Strip the rhyme away",
        ],
      ] as const
    ).forEach(([text, span]) => {
      it(`lists "${text}"`, () => {
        assert.deepEqual(listed(text, parse, "strip away"), [span]);
      });
    });

    ["She stripped the wallpaper.", "Strip that out and it's prose."].forEach(
      (text) => {
        it(`leaves "${text}" alone`, () => {
          assert.deepEqual(listed(text, parse, "strip away"), []);
        });
      },
    );

    it("lists a shared understanding", () => {
      assert.deepEqual(
        listed(
          "They never reach a shared understanding of the book.",
          parse,
          "shared understanding",
        ),
        ["shared understanding"],
      );
    });

    it("leaves a plain understanding to the broader entry", () => {
      assert.deepEqual(
        listed(
          "Our understanding of the rule changed.",
          parse,
          "shared understanding",
        ),
        [],
      );
    });
  });
});
