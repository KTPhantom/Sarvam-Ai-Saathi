import assert from "node:assert/strict";
import { test } from "node:test";
import { due } from "../lib/history.ts";
import { clock, FADE_AFTER, shouldSpeakHalfway, shouldWelcome } from "../lib/presence.ts";
import { seal, unseal } from "../lib/vault.ts";

const drift = { source: "paper", awayMs: 60_000, sinceSpokeMs: 600_000 } as const;

test("welcomes the learner back only after a real absence", () => {
  assert.equal(shouldWelcome(drift), true);
  assert.equal(shouldWelcome({ ...drift, awayMs: 3_000 }), false);
});

test("never treats other tabs as drifting when studying on the device", () => {
  assert.equal(shouldWelcome({ ...drift, source: "screen" }), false);
});

test("does not speak twice in quick succession", () => {
  assert.equal(shouldWelcome({ ...drift, sinceSpokeMs: 5_000 }), false);
});

test("speaks once at halfway, and fades with experience", () => {
  assert.equal(shouldSpeakHalfway(0.4, false, 0), false);
  assert.equal(shouldSpeakHalfway(0.5, false, 0), true);
  assert.equal(shouldSpeakHalfway(0.6, true, 0), false);
  assert.equal(shouldSpeakHalfway(0.5, false, FADE_AFTER), false);
});

test("formats the clock", () => {
  assert.equal(clock(65_000), "1:05");
  assert.equal(clock(-5), "0:00");
});

test("brings back topics that are unfinished or a day old", () => {
  const now = 10 * 86_400_000;
  const entry = (topic: string, daysAgo: number, explained: number) => ({
    topic, at: now - daysAgo * 86_400_000, minutes: 25, explained, total: 3,
  });
  const list = [entry("Fresh", 0, 3), entry("Old", 2, 3), entry("Partial", 0, 1), entry("Fixed", 0, 3), entry("fixed", 1, 1)];
  assert.deepEqual(due(list, now).map((e) => e.topic).sort(), ["Old", "Partial"]);
});

test("the answer key survives a round trip and rejects tampering", () => {
  const key = { topic: "t", question: "q", points: ["secret"], answer: "a", notes: "" };
  const sealed = seal(key);
  assert.deepEqual(unseal(sealed), key);
  assert.equal(sealed.includes("secret"), false);
  assert.equal(unseal(`AAAA${sealed.slice(4)}`), null);
  assert.equal(unseal(undefined), null);
});
