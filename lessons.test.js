import { test } from "node:test";
import assert from "node:assert/strict";
import { lessons, position } from "./lessons.js";
for (const [title, layout, answer] of lessons)
  test(title, () => {
    const g = position(layout);
    assert(!g.isGameOver());
    assert(g.move(answer));
    if (title.includes("مات")) assert(g.isCheckmate());
    if (title.includes("پات")) assert(g.isStalemate());
  });
