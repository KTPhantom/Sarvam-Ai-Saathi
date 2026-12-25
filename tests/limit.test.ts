import assert from "node:assert/strict";
import { test } from "node:test";
import { createLimiter, LIMITS, visitor } from "../lib/limit.ts";

const MINUTE = 60_000;

test("stops a visitor at the limit and lets them back after the window", () => {
  const limit = createLimiter(1000);
  for (let i = 0; i < LIMITS.plan; i++) assert.equal(limit("a", "plan", 0), 0);
  assert.equal(limit("a", "plan", MINUTE), 540);
  assert.equal(limit("a", "plan", 10 * MINUTE), 0);
});

test("counts each visitor and each kind of call separately", () => {
  const limit = createLimiter(1000);
  for (let i = 0; i <= LIMITS.plan; i++) limit("a", "plan", 0);
  assert.equal(limit("b", "plan", 0), 0);
  assert.equal(limit("a", "tts", 0), 0);
});

test("stops everyone at the daily cap, until the next day", () => {
  const limit = createLimiter(2);
  limit("a", "tts", 0);
  limit("b", "tts", 0);
  assert.ok(limit("c", "tts", 0) > 0);
  assert.equal(limit("c", "tts", 24 * 60 * MINUTE), 0);
});

test("ignores addresses the caller made up", () => {
  assert.equal(visitor(new Headers({ "x-forwarded-for": "1.1.1.1, 9.9.9.9" })), "9.9.9.9");
  assert.equal(visitor(new Headers()), "unknown");
});
