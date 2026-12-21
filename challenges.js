import puzzles from "./puzzles.json" with { type: "json" };
export function today(date = new Date()) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
}
export function challenge(day) {
  return puzzles[day % puzzles.length];
}
export function streak(days, day = today()) {
  let end = days.includes(day) ? day : day - 1;
  let count = 0;
  while (days.includes(end--)) count++;
  return count;
}
