import test from "node:test";
import assert from "node:assert/strict";
import { analyzeText } from "../src/prosody.js";

const words = [
  {
    word: "بے",
    code: "=",
    syllables: ["بے"],
    hija: "بلند (بے)",
    usool: "سببِ خفیف (=)",
    meaning: "بے / بغیر",
  },
];

const bahrs = [
  {
    name: "محفوظ دریاب",
    arkan: "رکن",
    pattern: "=",
  },
];

test("uses a saved word pattern and identifies an exact saved Bahr pattern", () => {
  const result = analyzeText("بے", words, bahrs);
  assert.equal(result.lines[0].words[0].entry.code, "=");
  assert.equal(result.lines[0].candidate.name, "محفوظ دریاب");
  assert.equal(result.lines[0].candidate.exactMatch, true);
});

test("does not infer a pattern or Bahr for a word missing from the dictionary", () => {
  const result = analyzeText("نزانگیں", words, bahrs);
  assert.equal(result.lines[0].words[0].entry, null);
  assert.deepEqual(result.lines[0].unknownWords, ["نزانگیں"]);
  assert.equal(result.lines[0].pattern, "");
  assert.equal(result.lines[0].candidate, null);
});
