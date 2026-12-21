const shapes = {
  p: '<path d="M13 39Q13 32 19 29Q14 23 19 18A7 7 0 1 1 29 18Q34 23 29 29Q35 32 35 39Z"/>',
  r: '<path d="M11 8H17V13H21V8H27V13H31V8H37V18L33 22V33L36 38H12L15 33V22L11 18Z"/><path d="M12 18H36M15 22H33M15 33H33"/>',
  n: '<path d="M11 39Q10 32 20 25L22 20L14 25Q10 30 6 24L12 12L17 9L17 4L23 8Q39 9 37 39Z"/><path d="M24 12Q33 17 32 34M14 16L16 15" fill="none"/>',
  b: '<circle cx="24" cy="7" r="3"/><path d="M19 30Q6 23 24 9Q42 23 29 30L34 38H14Z"/><path d="M24 22L30 15M18 29H30M17 33H31"/>',
  q:
    '<path d="M13 34L6 14L17 23L15 10L22 21L24 7L27 21L33 10L31 23L42 14L35 34L36 39H12Z"/><path d="M13 32Q24 29 35 32M13 35H35"/>' +
    [
      [6, 14],
      [15, 10],
      [24, 7],
      [33, 10],
      [42, 14],
    ]
      .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="2.4"/>')
      .join(""),
  k: '<path d="M24 4V14M19 8H29"/><path d="M13 37V31C-2 17 17 11 22 22Q16 13 24 12Q32 13 26 22C31 11 50 17 35 31V38Z"/><path d="M13 31Q24 25 35 31M13 35Q24 30 35 35M24 20V28" fill="none"/>',
};
export function piece({ type, color }) {
  return `<svg viewBox="0 0 48 48" class="piece ${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes[type]}<path d="M12 38H36L39 43H9Z"/></svg>`;
}
export function landscape() {
  let seed = 34;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let svg =
    '<svg width="100%" height="100%" viewBox="0 0 1500 940" preserveAspectRatio="none">';
  for (let i = 0; i < 470; i++) {
    const x = 1500 * rand(),
      y = 810 * rand();
    svg += `<circle cx="${x}" cy="${y}" r="${rand() * 1.5}" fill="white" opacity="${rand() * 0.8}"/>`;
  }
  for (let j = 0; j < 4; j++) {
    let d = "M0 950",
      trees = "";
    for (let x = 0; x <= 1510; x += 5) {
      const y =
        580 +
        j * 85 +
        75 * Math.sin(x / 118 + j * 3) +
        30 * Math.sin(x / 46 + j) +
        rand() * 13;
      d += "L" + x + " " + y;
      if (j > 1) {
        let h = rand() ** 3 * 95 + 12;
        trees += `<path transform="translate(${x} ${y + 14}) scale(${h / 100})" d="M0 -100L-12 -60L-6 -63L-19 -33L-10 -38L-25 0H25L10 -38L19 -33L6 -63L12 -60Z"/>`;
      }
    }
    svg += `<g fill="${["#594092", "#352969", "#211b49", "#0d0e26"][j]}"><path d="${d}L1510 950Z"/>${trees}</g>`;
  }
  return svg + "</svg>";
}
