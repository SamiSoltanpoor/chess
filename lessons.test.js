import { test } from "node:test";
import assert from "node:assert/strict";
import { lessons, position } from "./lessons.js";
for (const [title, layout, answer] of lessons)
  test(title, () => {
    const g = position(layout);
    assert(!g.isGameOver());
    for (const move of answer.split(" ")) assert(g.move(move));
    if (title.includes("مات")) assert(g.isCheckmate());
    if (title.includes("پات")) assert(g.isStalemate());
  });
