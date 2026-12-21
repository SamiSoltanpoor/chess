import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { choose, bots } from "./engine.js";
bots.forEach(([name], i) =>
  test(name, () => {
    const g = new Chess();
    for (const m of ["f3", "e5", "g4"]) g.move(m);
    const move = choose(g.fen(), i);
    assert(g.moves().includes(move));
    if (i === 4) assert.equal(move, "Qh4#");
  }),
);
import { lines } from "./openings.js";
test("all book lines are legal", () => {
  for (const line of lines) {
    const g = new Chess();
    for (const move of line.split(" ")) assert.equal(g.move(move).san, move);
  }
});
test("every bot varies its first move with either color", () => {
  for (const first of [null, ...new Chess().moves()]) {
    const g = new Chess();
    if (first) g.move(first);
    const legal = g.moves();
    for (let level = 0; level < bots.length; level++) {
      let previous;
      for (let i = 0; i < 5; i++) {
        const move = choose(g.fen(), level, g.history(), previous);
        assert(legal.includes(move));
        assert.notEqual(move, previous);
        previous = move;
      }
    }
  }
});
