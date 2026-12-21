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
    assert.equal(move, "Qh4#");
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
test("experienced bots avoid a defended pawn that costs their queen", () => {
  const fen = "6k1/8/8/3p4/4p3/8/4Q3/6K1 w - - 0 1";
  for (const level of [2, 3, 4]) assert.notEqual(choose(fen, level), "Qxe4");
});
test("bots take a free queen", () => {
  const fen = "7k/8/8/8/8/4q3/3P4/6K1 w - - 0 1";
  for (let level = 0; level < 5; level++)
    assert.equal(choose(fen, level), "dxe3");
});
