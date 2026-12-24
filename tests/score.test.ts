import assert from "node:assert/strict";
import { test } from "node:test";
import { accepted, ideaNumbers, judge, MAX_ATTEMPTS, parseObject } from "../lib/score.ts";

test("drops invalid and repeated idea numbers", () => {
  assert.deepEqual(ideaNumbers([1, 1, 2, 9, 0, "3"], 3), [1, 2]);
  assert.deepEqual(ideaNumbers("nope", 3), []);
});

test("reads JSON wrapped in extra text", () => {
  assert.deepEqual(parseObject('```json\n{"hint":"ok"}\n```'), { hint: "ok" });
});

test("rejects a reply with no JSON", () => {
  assert.throws(() => parseObject("sorry"));
});

test("passes only when every idea is covered", () => {
  assert.deepEqual(judge(3, 3, 1), { passed: true, revealed: false });
  assert.deepEqual(judge(2, 3, 1), { passed: false, revealed: false });
});

test("reveals the answer only after the last attempt", () => {
  assert.equal(judge(0, 3, MAX_ATTEMPTS - 1).revealed, false);
  assert.equal(judge(0, 3, MAX_ATTEMPTS).revealed, true);
});

test("counts an idea only when the grader is sure", () => {
  assert.deepEqual(accepted([0.95, 0.55, 0.6]), [1, 3]);
  assert.deepEqual(accepted([0.04, 0.03, 0.03]), []);
});
