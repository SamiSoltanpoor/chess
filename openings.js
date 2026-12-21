// Ordered by preference. Columns are White, replies to e4, d4, and other starts.
export const repertoires = [
  ["e4 Nc3 b3 d4 g3", "e5 d6 Nc6 b6", "d5 d6 Nc6 b6", "e5 d5 Nc6 b6"],
  ["e4 d4 Nf3 c4", "e5 e6 d5 Nc6", "d5 Nf6 e6", "d5 e5 Nf6"],
  ["d4 Nf3 c4 e4", "c6 e6 e5 c5", "Nf6 d5 e6 c6", "Nf6 e6 c5 g6"],
  ["e4 c4 Nf3 d4", "c5 d5 e5 d6", "Nf6 f5 d5", "c5 Nf6 g6"],
  ["Nf3 d4 e4 c4", "c5 e5 c6 e6", "Nf6 d5 e6", "Nf6 c5 e6 g6"],
];
export const lines = [
  "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4",
  "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4",
  "e4 e5 Bc4 Nf6 d3 Bc5",
  "e4 e5 Nc3 Nf6 Bc4 Nc6",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3",
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4",
  "e4 c5 c3 d5 exd5 Qxd5",
  "e4 e6 d4 d5 e5 c5 c3",
  "e4 e6 d4 d5 Nc3 Bb4",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5",
  "e4 c6 d4 d5 e5 Bf5",
  "e4 d5 exd5 Qxd5 Nc3 Qa5",
  "e4 d6 d4 Nf6 Nc3 g6",
  "d4 d5 c4 e6 Nc3 Nf6 Bg5",
  "d4 d5 c4 c6 Nf3 Nf6 Nc3",
  "d4 d5 Nf3 Nf6 Bf4 e6 e3",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6",
  "d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O",
  "d4 Nf6 Nf3 g6 g3 Bg7",
  "Nf3 d5 g3 Nf6 Bg2 e6 O-O",
  "Nf3 Nf6 c4 g6 Nc3 Bg7",
  "c4 e5 Nc3 Nf6 g3 d5",
  "c4 c5 Nc3 Nc6 g3 g6",
  "c4 Nf6 Nc3 e6 Nf3 d5",
];
export function opening(history, level, previous, legal) {
  if (!history || history.length >= 3 + level * 2) return;
  const [white, e4, d4, other] = repertoires[level];
  let choices;
  if (history.length < 2) {
    const first = history[0];
    choices = (
      !first ? white : first === "e4" ? e4 : first === "d4" ? d4 : other
    ).split(" ");
  } else {
    const prefix = history.join(" ") + " ";
    choices = [
      ...new Set(
        lines
          .filter((line) => line.startsWith(prefix))
          .map((line) => line.slice(prefix.length).split(" ")[0]),
      ),
    ];
  }
  choices = choices.filter((m) => legal.includes(m));
  if (choices.length > 1) choices = choices.filter((m) => m !== previous);
  return choices[Math.floor(Math.random() ** 1.5 * choices.length)];
}
