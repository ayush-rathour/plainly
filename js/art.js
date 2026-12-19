/* art.js - one flat, two-ink illustration per theme.
   Shapes use mix-blend-mode: multiply, so overlaps darken like overprinted ink.
   P.art(theme, variant) returns an <svg> string that fills its box (slice) */
(() => {
  const P = (window.Plainly = window.Plainly || {});
  const c = (n) => `var(--${n})`;
  const M = 'style="mix-blend-mode:var(--blend)"';
  const circle = (x, y, r, col) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c(col)}" ${M}/>`;
  const ring = (x, y, r, w, col) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c(col)}" stroke-width="${w}" ${M}/>`;
  const rect = (x, y, w, h, col, extra = "") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c(col)}" ${extra} ${M}/>`;
  const ell = (x, y, rx, ry, col) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c(col)}" ${M}/>`;
  const poly = (pts, col) => `<polygon points="${pts}" fill="${c(col)}" ${M}/>`;
  const line = (pts, col, w) =>
    `<polyline points="${pts}" fill="none" stroke="${c(col)}" stroke-width="${w}" stroke-linejoin="miter" ${M}/>`;
  const band = (x1, y1, x2, y2, col, w) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c(col)}" stroke-width="${w}" ${M}/>`;
  const flip = (s) => `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;

  // Each theme is a list of different artworks. A note takes the nth one for its theme
  // (or the one named by "art" in posts.json); the list wraps around if there are more notes.
  const gitArt = (a, b) => () =>
    rect(88, 22, 16, 156, b) +
    circle(72, 62, 26, a) +
    circle(150, 52, 24, b) +
    `<path d="M96 150 C96 98 150 112 150 62" fill="none" stroke="${c(a)}" stroke-width="16" ${M}/>`;
  const chev = (l, r) => () =>
    line("78,40 38,100 78,160", l, 18) + line("122,40 162,100 122,160", r, 18);
  const dual = (p, q) => () => p + q;
  const secure = (a, b) => () =>
    circle(100, 72, 46, a) + poly("82,96 118,96 140,172 60,172", b);
  const diag = (x, y, flipped) => () => (flipped ? flip(x + y) : x + y);

  const THEMES = {
    internet: [
      () =>
        ring(88, 112, 74, 24, "blue") +
        ring(88, 112, 38, 24, "blue") +
        circle(128, 88, 52, "teal"),
      () =>
        ring(100, 100, 68, 12, "blue") +
        ell(100, 100, 28, 68, "teal") +
        rect(32, 94, 136, 12, "orange"),
      () =>
        band(50, 60, 150, 70, "purple", 8) +
        band(150, 70, 100, 150, "purple", 8) +
        band(100, 150, 50, 60, "purple", 8) +
        circle(50, 60, 22, "orange") +
        circle(150, 70, 30, "blue") +
        circle(100, 150, 26, "teal"),
    ],
    api: [
      () =>
        ring(98, 96, 66, 14, "blue") +
        ring(98, 96, 34, 14, "blue") +
        circle(124, 126, 36, "teal"),
      () =>
        rect(24, 70, 60, 60, "blue") +
        rect(116, 70, 60, 60, "orange") +
        rect(84, 94, 32, 12, "teal"),
      () =>
        circle(70, 100, 40, "teal") +
        rect(100, 84, 70, 32, "blue") +
        rect(150, 64, 12, 72, "purple"),
    ],
    git: [
      gitArt("orange", "purple"),
      gitArt("teal", "blue"),
      () =>
        rect(50, 30, 14, 140, "blue") +
        rect(130, 30, 14, 140, "orange") +
        band(57, 60, 137, 110, "purple", 12) +
        circle(57, 60, 22, "teal") +
        circle(137, 110, 22, "purple"),
    ],
    design: [
      () => circle(92, 88, 54, "pink") + rect(100, 84, 84, 84, "yellow"),
      () => rect(36, 34, 58, 58, "yellow") + circle(112, 108, 50, "pink"),
      () =>
        circle(92, 76, 48, "pink") +
        rect(84, 96, 64, 64, "yellow", 'transform="rotate(22 116 128)"'),
      () => rect(28, 106, 72, 72, "yellow") + circle(112, 90, 58, "pink"),
      () => ring(100, 100, 64, 22, "pink") + rect(70, 70, 60, 60, "yellow"),
    ],
    code: [
      chev("purple", "teal"),
      chev("teal", "purple"),
      () =>
        rect(30, 60, 140, 16, "purple") +
        rect(30, 92, 100, 16, "teal") +
        rect(30, 124, 120, 16, "blue"),
      () =>
        circle(100, 100, 60, "yellow") +
        line("84,56 56,100 84,144", "purple", 14) +
        line("116,56 144,100 116,144", "teal", 14),
    ],
    database: [
      () =>
        rect(42, 60, 116, 84, "yellow") +
        ell(100, 60, 58, 22, "blue") +
        ell(100, 144, 58, 22, "blue"),
      () =>
        ell(100, 150, 64, 20, "blue") +
        ell(100, 115, 64, 20, "yellow") +
        ell(100, 80, 64, 20, "blue") +
        ell(100, 45, 64, 20, "yellow"),
      () =>
        rect(36, 36, 60, 60, "yellow") +
        rect(104, 36, 60, 60, "blue") +
        rect(36, 104, 60, 60, "blue") +
        circle(134, 134, 30, "teal"),
    ],
    security: [
      secure("purple", "pink"),
      secure("blue", "orange"),
      secure("teal", "purple"),
      () =>
        poly("100,24 164,48 156,118 100,176 44,118 36,48", "blue") +
        circle(100, 92, 30, "orange"),
      () => rect(52, 88, 96, 80, "orange") + ring(100, 76, 34, 16, "purple"),
    ],
    ai: [
      () =>
        circle(28, 124, 7, "purple") +
        circle(58, 120, 14, "purple") +
        circle(100, 124, 24, "purple") +
        circle(128, 84, 48, "teal"),
      () =>
        band(50, 100, 100, 50, "purple", 5) +
        band(50, 100, 100, 150, "purple", 5) +
        band(100, 50, 155, 100, "teal", 5) +
        band(100, 150, 155, 100, "teal", 5) +
        circle(50, 100, 16, "purple") +
        circle(100, 50, 16, "purple") +
        circle(100, 150, 16, "purple") +
        circle(155, 100, 34, "teal"),
      () =>
        circle(100, 100, 56, "teal") +
        rect(40, 90, 120, 20, "purple") +
        rect(90, 40, 20, 120, "purple"),
    ],
    deploy: [
      diag(
        band(-20, 90, 90, -20, "blue", 40),
        band(30, 230, 230, 30, "orange", 62),
        false,
      ),
      diag(
        band(-20, 90, 90, -20, "blue", 40),
        band(30, 230, 230, 30, "orange", 62),
        true,
      ),
      () =>
        poly("100,24 150,110 50,110", "orange") + rect(84, 110, 32, 50, "blue"),
      () =>
        rect(36, 110, 52, 52, "blue") +
        rect(96, 110, 52, 52, "teal") +
        rect(66, 52, 52, 52, "orange"),
    ],
    speed: [
      diag(
        band(-20, 134, 134, -20, "orange", 58),
        band(70, 240, 240, 70, "blue", 46),
        false,
      ),
      diag(
        band(-20, 134, 134, -20, "orange", 58),
        band(70, 240, 240, 70, "blue", 46),
        true,
      ),
      () =>
        ring(100, 110, 64, 22, "blue") + band(100, 110, 150, 60, "orange", 14),
      () =>
        rect(30, 120, 28, 50, "orange") +
        rect(66, 90, 28, 80, "blue") +
        rect(102, 60, 28, 110, "orange") +
        rect(138, 30, 28, 140, "blue"),
    ],
    os: [
      () =>
        line("52,86 100,40 148,86", "purple", 18) +
        line("52,114 100,160 148,114", "teal", 18),
      () => rect(30, 40, 110, 90, "purple") + rect(70, 80, 100, 90, "teal"),
      () =>
        ring(100, 100, 52, 26, "teal") +
        rect(90, 24, 20, 40, "purple") +
        rect(90, 136, 20, 40, "purple"),
    ],
    cloud: [
      () =>
        circle(68, 114, 34, "blue") +
        circle(112, 94, 46, "teal") +
        circle(152, 120, 30, "purple") +
        circle(150, 50, 22, "yellow"),
      () =>
        circle(80, 100, 36, "blue") +
        circle(116, 80, 44, "teal") +
        circle(148, 108, 30, "blue") +
        rect(80, 108, 70, 36, "teal"),
      () =>
        rect(30, 50, 140, 28, "blue") +
        rect(30, 86, 140, 28, "teal") +
        rect(30, 122, 140, 28, "purple") +
        circle(150, 150, 22, "yellow"),
    ],
  };

  P.art = (theme, variant = 0) => {
    const list = THEMES[theme] || THEMES.design;
    const draw = list[((variant % list.length) + list.length) % list.length];
    return `<svg class="art" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${draw()}</svg>`;
  };
  P.artThemes = Object.keys(THEMES);
  P.artCount = (theme) => (THEMES[theme] || THEMES.design).length;
})();
