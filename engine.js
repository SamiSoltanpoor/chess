import { opening } from "./openings.js";
import { Chess } from "chess.js";
// Name, estimated rating, label, search depth, variation in centipawns, hue, style
export const bots = [
  ["پیکو", 400, "تازه‌کار", 1, 210, 0, "کنجکاو"],
  ["نوا", 700, "مبتدی", 1, 85, 68, "مهره‌گیر"],
  ["آریا", 1000, "متوسط", 2, 40, 145, "موقعیتی"],
  ["سایه", 1300, "پیشرفته", 3, 18, 210, "تهاجمی"],
  ["تیتان", 1600, "حرفه‌ای", 4, 5, 295, "محاسبه‌گر"],
];
const value = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const timeout = Symbol("timeout");
function score(game, level) {
  const pieces = game.board().flat().filter(Boolean);
  const endgame = pieces.reduce((sum, p) => sum + value[p.type], 0) < 2600;
  const files = { w: Array(8).fill(0), b: Array(8).fill(0) };
  const bishops = { w: 0, b: 0 };
  for (const p of pieces)
    if (p.type === "p") files[p.color][p.square.charCodeAt(0) - 97]++;
  let total = 0;
  for (const { square, type, color } of pieces) {
    const c = square.charCodeAt(0) - 97,
      rank = +square[1];
    const advance = color === "w" ? rank - 1 : 8 - rank;
    const center = 7 - Math.abs(rank - 4.5) - Math.abs(c - 3.5);
    let bonus = 0;
    if (type === "k") {
      bonus = endgame ? center * 9 : -center * 7;
      if (!endgame && advance === 0 && (c === 6 || c === 2)) bonus += 38;
    } else if (type === "p") {
      bonus = center * 3 + advance * (endgame ? advance * 3 : 4);
      if (files[color][c] > 1) bonus -= 12;
      if (!files[color][c - 1] && !files[color][c + 1]) bonus -= 10;
    } else if (type === "r") {
      bonus = (!files[color][c] ? 16 : 0) + (advance === 6 ? 22 : 0);
    } else if (type === "q") {
      bonus = center * 2;
    } else {
      bonus = center * (level === 2 ? 10 : 7) + (advance ? 15 : 0);
      if (type === "b" && ++bishops[color] === 2) bonus += 30;
    }
    total += (value[type] + bonus) * (color === game.turn() ? 1 : -1);
  }
  return total;
}
function priority(m) {
  return (
    (m.includes("#") ? 100 : 0) +
    (m.includes("=Q") ? 12 : 0) +
    (m.includes("x") ? 6 : 0) +
    (m.includes("+") ? 3 : 0) +
    (m.startsWith("O") ? 2 : 0)
  );
}
function search(game, depth, alpha, beta, ctx, ply) {
  if (performance.now() > ctx.limit) throw timeout;
  if (game.isCheckmate()) return -100000 + ply;
  if (game.isDraw()) return 0;
  // Continue forced replies and exchanges past the normal search horizon.
  if (depth <= -ctx.extra) return score(game, ctx.level);
  const quiet = depth <= 0 && !game.inCheck();
  if (quiet) {
    alpha = Math.max(alpha, score(game, ctx.level));
    if (alpha >= beta) return alpha;
  }
  const moves = game.moves().filter((m) => !quiet || /[x=]/.test(m));
  moves.sort((a, b) => priority(b) - priority(a));
  for (const m of moves) {
    game.move(m);
    try {
      alpha = Math.max(
        alpha,
        -search(game, depth - 1, -beta, -alpha, ctx, ply + 1),
      );
    } finally {
      game.undo();
    }
    if (alpha >= beta) break;
  }
  return alpha;
}
export function choose(fen, level, history, previous) {
  const game = new Chess(fen);
  if (game.isGameOver()) return null;
  const moves = game.moves();
  const mate = moves.find((m) => m.endsWith("#"));
  if (mate) return mate;
  const book = opening(
    history ?? (fen === new Chess().fen() ? [] : undefined),
    level,
    previous,
    moves,
  );
  if (book) return book;
  const [, , , depth, variation] = bots[level];
  const ctx = {
    level,
    extra: 0,
    limit: performance.now() + [400, 500, 950, 1550, 2200][level],
  };
  const candidates = moves.map((m) => {
    let bias = (Math.random() - 0.5) * variation;
    if (level === 1 && m.includes("x")) bias += 40;
    if (level === 3 && m.includes("+")) bias += 24;
    if (level === 2 && m.startsWith("O")) bias += 15;
    if (history?.at(-4) === m) bias -= 45;
    return { m, bias, rank: priority(m) };
  });
  candidates.sort((a, b) => b.rank - a.rank);
  let best = candidates[0].m;
  try {
    for (let pass = level >= 2 ? 0 : 1; pass <= depth; pass++) {
      const d = Math.max(1, pass);
      ctx.extra = pass ? [0, 0, 1, 2, 4][level] : 0;
      let high = -Infinity,
        next = best;
      for (const item of candidates) {
        game.move(item.m);
        // Offset the alpha-beta window by the same root preference as the score.
        item.rank =
          item.bias - search(game, d - 1, -Infinity, item.bias - high, ctx, 1);
        game.undo();
        if (item.rank > high) {
          high = item.rank;
          next = item.m;
        }
      }
      // Never replace a complete result with an interrupted iteration.
      best = next;
      if (high > 99000) break;
      candidates.sort(
        (a, b) =>
          Number(b.m === best) - Number(a.m === best) || b.rank - a.rank,
      );
    }
  } catch (e) {
    if (e !== timeout) throw e;
  }
  return best;
}
