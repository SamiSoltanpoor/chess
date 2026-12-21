import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { challenge, streak, today } from "./challenges.js";
test("100 distinct daily puzzles with a unique mating move", () => {
  const seen = new Set();
  for (let day = 0; day < 100; day++) {
    const [fen, answer] = challenge(day);
    const g = new Chess(fen);
    assert.deepEqual(
      g
        .moves({ verbose: true })
        .filter((m) => m.san.endsWith("#"))
        .map((m) => m.lan),
      [answer],
    );
    seen.add(fen.split(" ")[0]);
  }
  assert.equal(seen.size, 100);
});
test("streak spans consecutive calendar days and expires after a missed day", () => {
  const d = today(new Date(2026, 1, 1));
  assert.equal(today(new Date(2026, 0, 31, 23, 59)), d - 1);
  assert.equal(streak([d - 2, d - 1], d), 2);
  assert.equal(streak([d - 3, d - 1, d], d), 2);
  assert.equal(streak([d - 2], d), 0);
});
