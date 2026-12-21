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
