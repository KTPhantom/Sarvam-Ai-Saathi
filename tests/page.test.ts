import assert from "node:assert/strict";
import { test } from "node:test";
import { htmlLang, inLanguage, type LanguageId, languages } from "../lib/languages.ts";
import { lines } from "../lib/lines.ts";
import { toNotes } from "../lib/page.ts";

test("turns a page into notes in reading order, without page furniture", () => {
  const notes = toNotes([
    { layout_tag: "page-number", text: "42", reading_order: 4 },
    { layout_tag: "paragraph", text: "Blue light\nscatters more.", reading_order: 2 },
    { layout_tag: "section-title", text: "9.4 Why is the sky blue?", reading_order: 1 },
    { layout_tag: "table", text: "<table><tr><th>Blue</th><td>450 nm</td></tr><tr><th>Red</th><td>700 nm</td></tr></table>", reading_order: 3 },
  ]);
  assert.equal(notes.title, "Why is the sky blue?");
  assert.equal(notes.text, "9.4 Why is the sky blue?\nBlue light scatters more.\nBlue: 450 nm\nRed: 700 nm");
});

test("a page with no words gives empty notes", () => {
  assert.deepEqual(toNotes([]), { title: "", text: "" });
});

test("every language speaks its lines in its own script", () => {
  const scripts: Record<string, RegExp> = {
    hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u, bn: /\p{Script=Bengali}/u, gu: /\p{Script=Gujarati}/u,
    kn: /\p{Script=Kannada}/u, ml: /\p{Script=Malayalam}/u, od: /\p{Script=Oriya}/u, pa: /\p{Script=Gurmukhi}/u,
    ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u, en: /\p{Script=Latin}/u,
  };
  for (const id of Object.keys(languages) as LanguageId[]) {
    const script = scripts[languages[id].code.slice(0, 2)];
    const { start, ...rest } = lines[id];
    for (const line of [start(""), ...Object.values(rest)]) assert.match(line as string, script, id);
  }
  assert.equal(htmlLang("odia"), "or-IN");
});

test("notices a text that is not in the learner's language", () => {
  assert.equal(inLanguage("tamil", ["Osmosis ஏன் நடக்கிறது?"]), true);
  assert.equal(inLanguage("tamil", ["Osmosis ஏன் நடக்கிறது?", "Why does water move?"]), false);
  assert.equal(inLanguage("english", ["Why does water move?"]), true);
});
