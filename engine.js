import { opening } from "./openings.js";
import { Chess } from "chess.js";
export const bots = [
  ["پیکو", 400, "تازه‌کار", 0, 0.78, 0],
  ["نوا", 700, "مبتدی", 1, 0.4, 68],
  ["آریا", 1000, "متوسط", 2, 0.2, 145],
  ["سایه", 1300, "پیشرفته", 2, 0.04, 210],
  ["تیتان", 1600, "حرفه‌ای", 3, 0, 295],
];
const value = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
function score(game) {
  let total = 0;
  game.board().forEach((row, r) =>
    row.forEach((p, c) => {
      if (!p) return;
      const center = 7 - Math.abs(r - 3.5) - Math.abs(c - 3.5);
      const position =
        p.type === "k"
          ? -center * 4
          : p.type === "p"
            ? center * 3 + (p.color === "w" ? 7 - r : r) * 6
            : center * ("nb".includes(p.type) ? 8 : 2);
      total += (value[p.type] + position) * (p.color === game.turn() ? 1 : -1);
    }),
  );
  return total;
}
function search(game, depth, a, b, limit) {
  if (performance.now() > limit) throw "timeout";
  if (game.isCheckmate()) return -100000 - depth;
  if (game.isDraw()) return 0;
  if (!depth) return score(game);
  const moves = game
    .moves()
    .sort((x, y) => Number(y.includes("x")) - Number(x.includes("x")));
  for (const m of moves) {
    game.move(m);
    try {
      a = Math.max(a, -search(game, depth - 1, -b, -a, limit));
    } finally {
      game.undo();
    }
    if (a >= b) break;
  }
  return a;
}
export function choose(fen, level, history, previous) {
  const game = new Chess(fen),
    moves = game.moves();
  if (!moves.length) return null;
  const book = opening(history, level, previous, moves);
  if (book) return book;
  const [, , , depth, random] = bots[level];
  let best = moves[Math.floor(Math.random() * moves.length)];
  if (!depth || Math.random() < random) return best;
  const limit = performance.now() + 2200;
  try {
    for (let d = 1; d <= depth; d++) {
      let high = -Infinity;
      for (const m of moves) {
        game.move(m);
        const s = -search(game, d - 1, -Infinity, -high, limit);
        game.undo();
        if (s > high) {
          high = s;
          best = m;
        }
      }
      moves.splice(moves.indexOf(best), 1);
      moves.unshift(best);
    }
  } catch (e) {
    if (e !== "timeout") throw e;
  }
  return best;
}
