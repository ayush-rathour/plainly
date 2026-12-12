// Plainly: header, footer, home page, note page and the rich-content renderer. Notes come from data/posts.json.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v = "") =>
  String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
// Inline formatting for note text: `code`, **bold**, [label](url).
const fmt = (v = "") =>
  esc(v)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(
      /\[([^\]]+)\]\((https?:[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>',
    );
const pretty = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const svg = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  chevron: svg('<path d="m6 9 6 6 6-6"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  up: svg('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  link: svg(
    '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  ),
};
const page = location.pathname.split("/").pop() || "index.html";
const topicHref = (c) => `index.html?topic=${encodeURIComponent(c)}#notes`;

// ---- Header (drawn immediately; topic links are filled in once notes load) ---
$("#header").innerHTML =
  `<a class="skip" href="#main">Skip to content</a><header class="header"><div class="w header-in">
<a class="logo" href="index.html"><img src="assets/favicon.svg" alt="" width="32" height="32"><span>${esc(SITE.name.charAt(0).toUpperCase() + SITE.name.slice(1).toLowerCase())}</span></a>
<nav class="nav" aria-label="Main">
<a href="index.html#notes"${page === "index.html" || page === "post.html" || page === "" ? ' aria-current="page"' : ""}>Notes</a>
<div class="dd"><button class="dd-btn" type="button" aria-expanded="false" aria-controls="topicMenu">Topics ${ICON.chevron}</button><div class="dd-menu" id="topicMenu" hidden></div></div>
<a href="about.html"${page === "about.html" ? ' aria-current="page"' : ""}>About</a></nav>
<div class="hnote" id="hnote" aria-hidden="true"></div>
<div class="header-tools">
<button class="search-btn" id="searchBtn" type="button" aria-label="Search notes" aria-haspopup="dialog">${ICON.search}<span>Search</span><kbd>/</kbd></button>
<a class="header-store" href="${esc(SITE.storeUrl)}">${esc(SITE.storeName)} store</a>
<button class="icon-btn menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="mpanel" aria-label="Open menu">${ICON.menu}</button>
</div></div>
<div class="progress" aria-hidden="true"><span id="bar"></span></div>
<div class="mpanel" id="mpanel" hidden><button class="mp-search" id="mSearch" type="button">${ICON.search}<span>Search notes</span></button><a href="index.html#notes">All notes</a><a href="about.html">About</a><p>Topics</p><div id="mTopics"></div><p>More</p><a href="${esc(SITE.storeUrl)}">Visit ${esc(SITE.storeName)}</a></div></header>`;

// Topics dropdown and mobile menu.
const dd = $(".dd-btn"),
  ddMenu = $("#topicMenu"),
  mBtn = $("#menuBtn"),
  mPanel = $("#mpanel");
const closeDD = () => {
  ddMenu.hidden = true;
  dd.setAttribute("aria-expanded", "false");
};
const closeMenu = () => {
  mPanel.hidden = true;
  mBtn.setAttribute("aria-expanded", "false");
  mBtn.innerHTML = ICON.menu;
  mBtn.setAttribute("aria-label", "Open menu");
};
dd.addEventListener("click", () => {
  const open = ddMenu.hidden;
  ddMenu.hidden = !open;
  dd.setAttribute("aria-expanded", String(open));
});
mBtn.addEventListener("click", () => {
  const open = mPanel.hidden;
  mPanel.hidden = !open;
  mBtn.setAttribute("aria-expanded", String(open));
  mBtn.innerHTML = open ? ICON.close : ICON.menu;
  mBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".dd")) closeDD();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeDD();
    closeMenu();
  }
  const q = $("#q");
  if (
    e.key === "/" &&
    q &&
    !/INPUT|TEXTAREA/.test(document.activeElement.tagName)
  ) {
    e.preventDefault();
    q.focus();
  }
});
$$("[data-store]").forEach((a) => (a.href = SITE.storeUrl + a.dataset.store));

// Header behaviour: hides while reading downwards, returns on scroll up; shows the note title on note pages.
const hdr = $(".header"),
  hnote = $("#hnote");
let lastY = scrollY;
addEventListener(
  "scroll",
  () => {
    const y = scrollY;
    const menuOpen = !mPanel.hidden || !ddMenu.hidden;
    hdr.classList.toggle("is-stuck", y > 8);
    if (Math.abs(y - lastY) > 6) {
      hdr.classList.toggle("is-hidden", !menuOpen && y > lastY && y > 240);
      lastY = y;
    }
    const showNote = !!hnote.textContent && y > 520;
    hnote.classList.toggle("on", showNote);
    hdr.classList.toggle("showing-note", showNote);
  },
  { passive: true },
);
hdr.addEventListener("focusin", () => hdr.classList.remove("is-hidden"));
mPanel.addEventListener("click", (e) => {
  if (e.target.closest("a")) closeMenu();
});
addEventListener("resize", () => innerWidth > 820 && closeMenu());

// Search palette: instant results across every note and section heading, on every page.
let ALL = [];
const pal = document.createElement("div");
pal.className = "pal";
pal.hidden = true;
pal.innerHTML = `<div class="pal-bg" data-close></div><div class="pal-box" role="dialog" aria-modal="true" aria-label="Search notes"><label class="pal-in">${ICON.search}<input id="palQ" type="search" placeholder="Search notes, topics and sections" autocomplete="off" aria-controls="palList"><kbd>Esc</kbd></label><div class="pal-list" id="palList" role="listbox"></div><div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>`;
document.body.appendChild(pal);
const palQ = $("#palQ"),
  palList = $("#palList");
let palSel = 0,
  palPrev = null;
const palItem = (p, hint, hash = "") =>
  `<a role="option" href="${link(p)}${hash}"><b>${esc(p.title)}</b><small>${esc(p.category)} · ${esc(p.read_time)}${hint ? ` · in “${esc(hint)}”` : ""}</small></a>`;
const palSearch = () => {
  const toks = palQ.value.toLowerCase().split(/\s+/).filter(Boolean);
  if (!toks.length) {
    palList.innerHTML = ALL.length
      ? `<p class="pal-h">Latest notes</p>${ALL.slice(0, 5)
          .map((p) => palItem(p))
          .join("")}<p class="pal-h">Topics</p><div class="pal-chips">${[
          ...new Set(ALL.map((p) => p.category)),
        ]
          .sort()
          .map((c) => `<a href="${topicHref(c)}">${esc(c)}</a>`)
          .join("")}</div>`
      : '<p class="pal-empty">Notes are not loaded yet.</p>';
    palSel = -1;
    return;
  }
  const hits = [];
  ALL.forEach((p) => {
    const t = p.title.toLowerCase(),
      c = p.category.toLowerCase(),
      d = `${p.description} ${p.intro}`.toLowerCase();
    let score = 0,
      ok = true,
      sec = null;
    toks.forEach((k) => {
      let m = 0;
      if (t.includes(k)) m = Math.max(m, t.startsWith(k) ? 9 : 6);
      if (c.includes(k)) m = Math.max(m, 4);
      const si = p.sections.findIndex((x) =>
        x.heading.toLowerCase().includes(k),
      );
      if (si > -1) {
        m = Math.max(m, 3);
        if (!sec) sec = si;
      }
      if (d.includes(k)) m = Math.max(m, 1);
      if (!m) ok = false;
      score += m;
    });
    if (ok) hits.push({ p, score, sec });
  });
  hits.sort((a, b) => b.score - a.score);
  palList.innerHTML = hits.length
    ? hits
        .slice(0, 8)
        .map(({ p, sec }) =>
          palItem(
            p,
            sec != null ? p.sections[sec].heading : "",
            sec != null ? `#s${sec}` : "",
          ),
        )
        .join("")
    : `<p class="pal-empty">No notes match “${esc(palQ.value.trim())}”. Try a shorter word or a topic name.</p>`;
  palSel = hits.length ? 0 : -1;
};
const palMark = () =>
  $$("a[role=option]", palList).forEach((a, i) => {
    a.classList.toggle("on", i === palSel);
    a.setAttribute("aria-selected", String(i === palSel));
    if (i === palSel) a.scrollIntoView({ block: "nearest" });
  });
const openPal = () => {
  if (!pal.hidden) return;
  palPrev = document.activeElement;
  closeDD();
  closeMenu();
  pal.hidden = false;
  document.documentElement.style.overflow = "hidden";
  palQ.value = "";
  palSearch();
  palMark();
  palQ.focus();
};
const closePal = () => {
  if (pal.hidden) return;
  pal.hidden = true;
  document.documentElement.style.overflow = "";
  if (palPrev && palPrev.focus) palPrev.focus();
};
$("#searchBtn").addEventListener("click", openPal);
$("#mSearch").addEventListener("click", openPal);
pal.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]") || e.target.closest("a")) closePal();
});
palQ.addEventListener("input", () => {
  palSearch();
  palMark();
});
palQ.addEventListener("keydown", (e) => {
  const n = $$("a[role=option]", palList).length;
  if (e.key === "ArrowDown" && n) {
    e.preventDefault();
    palSel = (palSel + 1) % n;
    palMark();
  } else if (e.key === "ArrowUp" && n) {
    e.preventDefault();
    palSel = (palSel - 1 + n) % n;
    palMark();
  } else if (e.key === "Enter" && palSel > -1) {
    e.preventDefault();
    $$("a[role=option]", palList)[palSel].click();
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    pal.hidden ? openPal() : closePal();
  } else if (e.key === "Escape") closePal();
  else if (
    e.key === "/" &&
    !$("#q") &&
    pal.hidden &&
    !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)
  ) {
    e.preventDefault();
    openPal();
  }
});

// Scroll-reveal: anything with .rv (or a figure) fades in once; also drives chart animations.
const revealIO =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("in");
              revealIO.unobserve(e.target);
            }
          }),
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      )
    : null;
const reveal = (root = document) =>
  $$(".rv,.fig", root).forEach((el) =>
    revealIO ? revealIO.observe(el) : el.classList.add("in"),
  );

// Back-to-top button.
document.body.insertAdjacentHTML(
  "beforeend",
  `<button class="totop" id="totop" type="button" aria-label="Back to top">${ICON.up}</button>`,
);
$("#totop").addEventListener("click", () =>
  scrollTo({ top: 0, behavior: "smooth" }),
);
addEventListener(
  "scroll",
  () => $("#totop").classList.toggle("on", scrollY > 700),
  { passive: true },
);

// ---- Shared pieces ----------------------------------------------------------
const cover = (p, big) =>
  `<div class="cover cover-${esc(p.theme)}${big ? " cover-big" : ""}" aria-hidden="true"><span class="cover-no">N° ${esc(p.number)}</span>${COVERS.art[p.theme]}<span class="cover-word">${esc(COVERS.words[p.theme] || "EXPLORE. LEARN. BUILD.")}</span><span class="cover-foot">${esc(SITE.name.charAt(0).toUpperCase() + SITE.name.slice(1).toLowerCase())}</span></div>`;
const link = (p) => `post.html?slug=${encodeURIComponent(p.slug)}`;
const card = (p, i = 0) =>
  `<a class="card rv" style="--d:${(i % 3) * 0.08}s" href="${link(p)}">${cover(p)}<div class="card-body"><p class="meta"><span>${esc(p.category)}</span><span>${esc(p.read_time)}</span></p><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><p class="card-date">${esc(pretty(p.published))}</p></div></a>`;

function fillChrome(posts) {
  ALL = posts;
  if (!pal.hidden) palSearch();
  const counts = {};
  posts.forEach((p) => (counts[p.category] = (counts[p.category] || 0) + 1));
  const cats = Object.keys(counts).sort();
  const now = new URLSearchParams(location.search).get("topic");
  ddMenu.innerHTML =
    (posts.length
      ? `<a href="index.html#notes">All notes<span>${posts.length}</span></a>`
      : "") +
    cats
      .map(
        (c) =>
          `<a href="${topicHref(c)}"${c === now ? ' aria-current="page"' : ""}>${esc(c)}<span>${counts[c]}</span></a>`,
      )
      .join("") +
    (posts.length
      ? `<a class="dd-more" href="${link(posts[Math.floor(Math.random() * posts.length)])}">Surprise me<span>↗</span></a>`
      : "");
  $("#mTopics").innerHTML = cats
    .map(
      (c) => `<a href="${topicHref(c)}">${esc(c)}<span>${counts[c]}</span></a>`,
    )
    .join("");
  const latest = posts
    .slice(0, 4)
    .map((p) => `<a href="${link(p)}">${esc(p.title)}</a>`)
    .join("");
  $("#footer").innerHTML = `<footer class="footer"><div class="w">
<div class="footer-cta"><div><h2>Prefer something to print and revise from?</h2><p>${esc(SITE.storeName)} has study packs, templates and developer posters made for people learning this stuff.</p></div><a class="btn btn-lime" href="${esc(SITE.storeUrl)}/explore.html?cat=study">Browse study packs ${ICON.arrow.replace("<svg", '<svg width="18" height="18"')}</a></div>
<div class="footer-grid"><div><a class="logo" href="index.html"><img src="assets/favicon.svg" alt="" width="32" height="32"><span>${esc(SITE.name.charAt(0).toUpperCase() + SITE.name.slice(1).toLowerCase())}</span></a><p>${esc(SITE.tagline)} Free to read, always.</p></div>
<div><h3>Latest notes</h3>${latest}</div>
<div><h3>Topics</h3>${cats.map((c) => `<a href="${topicHref(c)}">${esc(c)}</a>`).join("")}</div>
<div><h3>${esc(SITE.storeName)}</h3><a href="${esc(SITE.storeUrl)}">Store home</a><a href="${esc(SITE.storeUrl)}/free-resources.html">Free resources</a><a href="${esc(SITE.storeUrl)}/contact.html">Contact</a></div></div>
<div class="footer-bar"><span>© ${new Date().getFullYear()} ${esc(SITE.author)}. A ${esc(SITE.storeName)} project.</span><a href="#top">Back to top ↑</a></div></div></footer>`;
}

// ---- Rich content blocks ------------------------------------------------------
// Each block is { type, ... } inside a section's "blocks" array. See README for the full list.
const KW = {
  js: "const let var function return if else for while new class import export from await async try catch throw typeof of in this null undefined true false default switch case break",
  py: "def return if elif else for while import from as class with try except raise in not and or is None True False lambda yield print",
  sql: "SELECT FROM WHERE JOIN LEFT RIGHT INNER ON GROUP BY ORDER LIMIT INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE PRIMARY KEY FOREIGN REFERENCES AND OR NOT NULL AS COUNT SUM AVG MAX MIN DISTINCT HAVING DESC ASC INTEGER TEXT VARCHAR DEFAULT BEGIN COMMIT ROLLBACK INDEX",
  css: "important",
  bash: "git cd ls npm npx python3 curl echo mkdir cat export sudo pip node if then fi for do done",
};
function highlight(code, lang = "js") {
  const l = lang.toLowerCase();
  const group =
    {
      javascript: "js",
      json: "js",
      ts: "js",
      python: "py",
      sh: "bash",
      shell: "bash",
      http: "bash",
      yaml: "bash",
      html: "html",
      xml: "html",
    }[l] || l;
  const kws = (KW[group] || KW.js).split(" ");
  const cm =
    group === "bash" || group === "py"
      ? "#.*"
      : group === "sql"
        ? "--.*"
        : group === "html"
          ? "<!--[\\s\\S]*?-->"
          : group === "css"
            ? "/\\*[\\s\\S]*?\\*/"
            : "\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/";
  const re = new RegExp(
    `(${cm})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`[^\`]*\`)|(<\\/?[a-zA-Z][\\w-]*)|\\b(${kws.join("|")})\\b|(\\b\\d+(?:\\.\\d+)?\\b)|(\\b[a-zA-Z_]\\w*(?=\\())`,
    group === "sql" ? "gi" : "g",
  );
  let out = "",
    last = 0,
    m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    const cls = m[1]
      ? "c"
      : m[2]
        ? "s"
        : m[3]
          ? group === "html"
            ? "t"
            : null
          : m[4]
            ? "k"
            : m[5]
              ? "n"
              : "f";
    out += cls ? `<span class="tk-${cls}">${esc(m[0])}</span>` : esc(m[0]);
    last = m.index + m[0].length;
    if (m[0] === "") re.lastIndex++;
  }
  return out + esc(code.slice(last));
}

const cap = (b) =>
  b.caption ? `<p class="blk-cap">${fmt(b.caption)}</p>` : "";
const fig = (b, inner) =>
  `<div class="blk"><div class="fig">${b.title ? `<p class="fig-t">${esc(b.title)}</p>` : ""}${inner}</div>${cap(b)}</div>`;
const PALETTE = [
  "#cbf36a",
  "#8b73ff",
  "#7fd6ff",
  "#ffb86b",
  "#ff8fab",
  "#06d6a0",
];
const niceMax = (v) => {
  const p = Math.pow(10, Math.floor(Math.log10(v || 1)));
  return [1, 2, 2.5, 5, 10].find((m) => m * p >= v) * p;
};

const BLOCKS = {
  p: (b) => `<p>${fmt(b.t)}</p>`,
  h3: (b) => `<h3>${esc(b.t)}</h3>`,
  list: (b) =>
    `<${b.ordered ? "ol" : "ul"} class="ls">${b.items.map((i) => `<li>${fmt(i)}</li>`).join("")}</${b.ordered ? "ol" : "ul"}>`,
  quote: (b) =>
    `<blockquote class="quote"><p>${fmt(b.t)}</p>${b.by ? `<cite>${esc(b.by)}</cite>` : ""}</blockquote>`,
  callout: (b) =>
    `<div class="blk"><div class="co ${esc(b.kind || "tip")}"><span class="co-i">${b.kind === "warn" ? "!" : b.kind === "note" ? "i" : "✦"}</span><div>${b.title ? `<b>${esc(b.title)}</b>` : ""}<p>${fmt(b.t)}</p></div></div></div>`,
  code: (b) =>
    `<div class="blk"><div class="code"><div class="code-h"><i></i><i></i><i></i><span>${esc(b.file || b.lang || "code")}</span><button type="button" data-copy>Copy</button></div><pre><code>${highlight(b.code, b.lang)}</code></pre></div>${cap(b)}</div>`,
  table: (b) =>
    `<div class="blk"><div class="fig scroll-x"><table class="tbl">${b.title ? `<caption>${esc(b.title)}</caption>` : ""}<thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${fmt(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${cap(b)}</div>`,
  stats: (b) =>
    `<div class="blk"><div class="stats">${b.items.map(([v, l]) => `<div class="st"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("")}</div>${cap(b)}</div>`,
  compare: (b) =>
    `<div class="blk"><div class="cmp">${[b.left, b.right].map((s) => `<div><h4>${esc(s.title)}</h4><ul>${s.items.map((i) => `<li>${fmt(i)}</li>`).join("")}</ul></div>`).join("")}</div>${cap(b)}</div>`,
  timeline: (b) =>
    `<div class="blk"><ul class="tl">${b.items.map(([k, t]) => `<li><b>${esc(k)}</b><span>${fmt(t)}</span></li>`).join("")}</ul>${cap(b)}</div>`,
  checklist: (b) =>
    `<div class="blk"><ul class="chk">${b.items.map((i) => `<li>${fmt(i)}</li>`).join("")}</ul>${cap(b)}</div>`,
  flow: (b) =>
    fig(
      b,
      `<div class="flow${b.vertical ? " v" : ""}">${b.steps.map(([t, s], i) => `<div class="flow-s"><span class="flow-n">${String(i + 1).padStart(2, "0")}</span><b>${esc(t)}</b>${s ? `<small>${fmt(s)}</small>` : ""}</div>`).join("")}</div>`,
    ),
  layers: (b) =>
    fig(
      b,
      `<div class="layers">${b.items.map(([t, s, tag], i) => `<div class="lay" style="--h:${[72, 255, 195, 30, 340, 160][i % 6]}">${tag ? `<em>${esc(tag)}</em>` : "<em>" + (i + 1) + "</em>"}<b>${esc(t)}</b><span>${fmt(s)}</span></div>`).join("")}</div>`,
    ),
  bars: (b) => {
    const max = b.max || Math.max(...b.data.map((d) => d[1]));
    return fig(
      b,
      `<div class="bars">${b.data.map(([l, v]) => `<div class="bar"><span>${esc(l)}</span><div class="bar-t"><i style="--w:${Math.max(2, (v / max) * 100)}%"></i></div><b>${esc(v)}${esc(b.unit || "")}</b></div>`).join("")}</div>`,
    );
  },
  donut: (b) => {
    const tot = b.data.reduce((a, d) => a + d[1], 0);
    let off = 0;
    const rings = b.data
      .map(([l, v], i) => {
        const pc = (v / tot) * 100;
        const c = `<circle r="15.9155" cx="21" cy="21" fill="none" stroke="${PALETTE[i % 6]}" stroke-width="6" style="--v:${pc - 0.6}" stroke-dashoffset="${-off}"/>`;
        off += pc;
        return c;
      })
      .join("");
    return fig(
      b,
      `<div class="donut"><svg viewBox="0 0 42 42" role="img" aria-label="${esc(b.title || "Chart")}"><circle r="15.9155" cx="21" cy="21" fill="none" stroke="#151934" stroke-width="6" style="stroke-dasharray:100 100"/>${rings}</svg><div class="legend">${b.data.map(([l, v], i) => `<div><i style="--c:${PALETTE[i % 6]}"></i>${esc(l)}<b>${esc(v)}${esc(b.unit || "%")}</b></div>`).join("")}</div></div>`,
    );
  },
  line: (b) => {
    const W = 680,
      H = 240,
      L = 44,
      R = 16,
      T = 16,
      B = 34;
    const all = b.series.flatMap((s) => s.values),
      max = niceMax(Math.max(...all)),
      n = b.labels.length;
    const x = (i) => L + (i * (W - L - R)) / (n - 1),
      y = (v) => T + (1 - v / max) * (H - T - B);
    const grid = [0, 0.25, 0.5, 0.75, 1]
      .map(
        (f) =>
          `<line x1="${L}" x2="${W - R}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="#1f2444"/><text x="${L - 8}" y="${y(max * f) + 4}" text-anchor="end">${Math.round(max * f)}</text>`,
      )
      .join("");
    const xl = b.labels
      .map(
        (l, i) =>
          `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${esc(l)}</text>`,
      )
      .join("");
    const lines = b.series
      .map(
        (s, k) =>
          `<path class="ln" pathLength="1" stroke="${PALETTE[k % 6]}" d="M${s.values.map((v, i) => `${x(i)} ${y(v)}`).join("L")}"/>` +
          s.values
            .map(
              (v, i) =>
                `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="${PALETTE[k % 6]}"/>`,
            )
            .join(""),
      )
      .join("");
    const lg =
      b.series.length > 1
        ? `<div class="legend" style="margin-top:12px;grid-auto-flow:column;justify-content:start;gap:22px">${b.series.map((s, k) => `<div><i style="--c:${PALETTE[k % 6]}"></i>${esc(s.name)}</div>`).join("")}</div>`
        : "";
    return fig(
      b,
      `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(b.title || "Line chart")}">${grid}${xl}${lines}</svg>${lg}`,
    );
  },
  sequence: (b) => {
    const n = b.actors.length,
      W = 720,
      gap = W / n,
      H = 70 + b.msgs.length * 46;
    const ax = (i) => gap * i + gap / 2;
    const actors = b.actors
      .map(
        (a, i) =>
          `<rect class="box" x="${ax(i) - 56}" y="6" width="112" height="34" rx="9"/><text x="${ax(i)}" y="28" text-anchor="middle">${esc(a)}</text><line class="life" x1="${ax(i)}" x2="${ax(i)}" y1="40" y2="${H - 6}"/>`,
      )
      .join("");
    const msgs = b.msgs
      .map(([f, t, txt, dash], k) => {
        const y = 74 + k * 46,
          x1 = ax(f),
          x2 = ax(t),
          dir = x2 > x1 ? -1 : 1,
          cls = dash ? " d" : "";
        return `<line class="msg${cls}" x1="${x1}" x2="${x2 + dir * 6}" y1="${y}" y2="${y}"/><path class="arr${cls}" d="M${x2} ${y}l${dir * 9} -5v10z"/><text x="${(x1 + x2) / 2}" y="${y - 8}" text-anchor="middle">${esc(txt)}</text>`;
      })
      .join("");
    return fig(
      b,
      `<div class="scroll-x"><svg class="dg" style="min-width:560px" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(b.title || "Sequence diagram")}">${actors}${msgs}</svg></div>`,
    );
  },
  gitgraph: (b) => {
    const gx = 78,
      gy = 48,
      W = 70 + b.commits.length * gx,
      H = 44 + b.lanes.length * gy;
    const pos = {};
    b.commits.forEach((c, i) => (pos[c.id] = [50 + i * gx, 36 + c.lane * gy]));
    const col = (l) => PALETTE[l % 6];
    const edges = b.commits
      .map((c) =>
        (c.from || [])
          .map((p) => {
            const [x1, y1] = pos[p],
              [x2, y2] = pos[c.id];
            const d =
              y1 === y2
                ? `M${x1} ${y1}H${x2}`
                : `M${x1} ${y1}C${x1 + 34} ${y1} ${x2 - 34} ${y2} ${x2} ${y2}`;
            return `<path d="${d}" fill="none" stroke="${col(Math.max(c.lane, b.commits.find((q) => q.id === p).lane))}" stroke-width="3"/>`;
          })
          .join(""),
      )
      .join("");
    const dots = b.commits
      .map(
        (c) =>
          `<circle cx="${pos[c.id][0]}" cy="${pos[c.id][1]}" r="8" fill="#07080f" stroke="${col(c.lane)}" stroke-width="3"/><text x="${pos[c.id][0]}" y="${pos[c.id][1] + 26}" text-anchor="middle" class="sub">${esc(c.msg || "")}</text>`,
      )
      .join("");
    const lanes = b.lanes
      .map(
        (l, i) =>
          `<text x="0" y="${36 + i * gy - 16}" style="fill:${col(i)}">${esc(l)}</text>`,
      )
      .join("");
    return fig(
      b,
      `<div class="scroll-x"><svg class="dg" style="min-width:${Math.min(W, 560)}px" viewBox="-6 -4 ${W + 6} ${H}" role="img" aria-label="${esc(b.title || "Git branch diagram")}">${lanes}${edges}${dots}</svg></div>`,
    );
  },
  er: (b) =>
    fig(
      b,
      `<div class="er">${b.tables.map((t, i) => `${i && b.links?.[i - 1] ? `<div class="er-r">${esc(b.links[i - 1])}</div>` : ""}<div class="er-t"><b>${esc(t.name)}</b>${t.cols.map((c) => `<div class="${c.startsWith("🔑") ? "k" : c.startsWith("↪") ? "fk" : ""}">${esc(c)}</div>`).join("")}</div>`).join("")}</div>`,
    ),
  figure: (b) => fig(b, b.svg),
};

function renderBlock(b) {
  const fn = BLOCKS[b.type];
  if (!fn) {
    console.warn("Unknown block type", b.type);
    return "";
  }
  return fn(b);
}

// Words in a note (text + blocks) for the read-time estimate; each visual adds ~12 seconds.
const textOf = (v) =>
  typeof v === "string"
    ? v
    : Array.isArray(v)
      ? v.map(textOf).join(" ")
      : v && typeof v === "object"
        ? Object.entries(v)
            .filter(([k]) => k !== "svg")
            .map(([, x]) => textOf(x))
            .join(" ")
        : "";
const wordCount = (p) => {
  const words = textOf([
    p.intro,
    p.takeaway,
    p.sections.map((s) => [
      s.body,
      (s.blocks || []).filter((b) => b.type !== "code").map(textOf),
    ]),
  ]).split(/\s+/).length;
  const visuals = p.sections.reduce(
    (n, s) =>
      n +
      (s.blocks || []).filter(
        (b) => !["p", "h3", "list", "callout", "quote"].includes(b.type),
      ).length,
    0,
  );
  return words + visuals * 40;
};

// ---- Load notes: newest first, with note numbers and read times filled in ----
const REQUIRED = [
  "slug",
  "title",
  "description",
  "category",
  "published",
  "theme",
  "intro",
  "sections",
  "takeaway",
];
fetch("data/posts.json")
  .then((r) => {
    if (!r.ok) throw new Error("load");
    return r.json();
  })
  .then((posts) => {
    posts.forEach((p) => {
      // Ignore empty/null entries so one bad block can never break the whole site
      p.sections = (p.sections || []).filter(Boolean);
      p.sections.forEach((s) => {
        if (s.blocks) s.blocks = s.blocks.filter(Boolean);
      });
      const miss = REQUIRED.filter((k) => !(k in p));
      if (miss.length)
        console.warn(
          `Note "${p.slug || p.title}" is missing: ${miss.join(", ")}`,
        );
      if (!COVERS.art[p.theme]) p.theme = "code";
      p.read_time = `${Math.max(1, Math.round(wordCount(p) / 200))} min read`;
    });
    posts.sort((a, b) => a.published.localeCompare(b.published));
    posts.forEach((p, i) => (p.number = String(i + 1).padStart(2, "0")));
    posts.reverse();
    fillChrome(posts);
    if ($("#grid")) home(posts);
    if ($("#article")) article(posts);
  })
  .catch((err) => {
    console.error("Plainly failed to load notes:", err);
    fillChrome([]);
    const box = $("#grid") || $("#article");
    if (box)
      box.innerHTML =
        '<p class="empty">Notes are temporarily unavailable. Please try again shortly.</p>';
  });

// ---- Home page --------------------------------------------------------------
function home(posts) {
  const counts = {};
  posts.forEach((p) => (counts[p.category] = (counts[p.category] || 0) + 1));
  const cats = ["All", ...Object.keys(counts).sort()];
  const params = new URLSearchParams(location.search);
  let active = cats.includes(params.get("topic")) ? params.get("topic") : "All";
  const chips = $("#chips"),
    search = $("#q"),
    grid = $("#grid"),
    empty = $("#empty");

  const latest = posts[0];
  const mins = posts.reduce((a, p) => a + parseInt(p.read_time), 0);
  $("#stats").innerHTML = [
    [posts.length, "Posts"],
    [cats.length - 1, "Topics"],
    [mins, "Min read"],
    ["0", "Sign-ups"],
  ]
    .map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`)
    .join("");
  $("#mq").innerHTML = [
    ...posts.map((p) => p.title),
    ...posts.map((p) => p.title),
  ]
    .map((t) => `<span>${esc(t)}</span>`)
    .join("");
  $("#feat").innerHTML =
    `<a class="feat-card" href="${link(latest)}">${cover(latest, true)}<div class="feat-txt"><p class="meta"><span>Latest note</span><span>${esc(latest.read_time)}</span></p><h3>${esc(latest.title)}</h3><p>${esc(latest.description)}</p><span class="more-link">Read the note ${ICON.arrow}</span></div></a>`;

  const drawChips = () => {
    chips.innerHTML = cats
      .map(
        (c) =>
          `<button class="chip" type="button" data-cat="${esc(c)}" aria-pressed="${c === active}">${esc(c)}<small>${c === "All" ? posts.length : counts[c]}</small></button>`,
      )
      .join("");
  };
  const render = () => {
    const q = search.value.trim().toLowerCase();
    const filtering = active !== "All" || q;
    const shown = posts.filter(
      (p) =>
        (active === "All" || p.category === active) &&
        (!q ||
          `${p.title} ${p.description} ${p.category} ${p.intro}`
            .toLowerCase()
            .includes(q)),
    );
    const list = filtering ? shown : shown.slice(1); // the latest note already sits in the featured card
    $("#feat-wrap").hidden = !!filtering;
    grid.innerHTML = list.map(card).join("");
    reveal(grid);
    empty.hidden = list.length > 0;
  };
  chips.addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    active = b.dataset.cat;
    history.replaceState(
      null,
      "",
      active === "All"
        ? location.pathname + "#notes"
        : `?topic=${encodeURIComponent(active)}#notes`,
    );
    drawChips();
    render();
  });
  search.addEventListener("input", render);
  drawChips();
  render();
  reveal();
  if (params.get("search")) search.focus({ preventScroll: true });
}

// ---- Note page --------------------------------------------------------------
function setMeta(sel, attr, name, content) {
  let el = document.head.querySelector(sel);
  if (!el) {
    el = document.createElement(sel.startsWith("link") ? "link" : "meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute(sel.startsWith("link") ? "href" : "content", content);
}

function article(posts) {
  const box = $("#article");
  const slug = new URLSearchParams(location.search).get("slug");
  const p = posts.find((x) => x.slug === slug);
  if (!p) {
    document.title = `Note not found | ${SITE.name}`;
    box.innerHTML =
      '<section class="page-hero"><div class="w"><h1>We couldn\'t find that note.</h1><p class="lede">The link may be old or mistyped. Every note is on the home page.</p><p><a class="btn" href="index.html#notes">Browse all notes</a></p></div></section>';
    return;
  }
  const url =
    location.origin + location.pathname + "?slug=" + encodeURIComponent(p.slug);
  document.title = `${p.title} | ${SITE.name}`;
  hnote.textContent = p.title;
  setMeta('meta[name="description"]', "name", "description", p.description);
  setMeta('link[rel="canonical"]', "rel", "canonical", url);
  setMeta('meta[property="og:title"]', "property", "og:title", document.title);
  setMeta(
    'meta[property="og:description"]',
    "property",
    "og:description",
    p.description,
  );
  setMeta('meta[property="og:type"]', "property", "og:type", "article");
  setMeta('meta[property="og:url"]', "property", "og:url", url);
  const ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: p.title,
    description: p.description,
    datePublished: p.published,
    author: { "@type": "Person", name: SITE.author },
    publisher: { "@type": "Organization", name: SITE.name },
  });
  document.head.appendChild(ld);

  const i = posts.indexOf(p);
  const newer = posts[i - 1],
    older = posts[i + 1];
  const related = posts
    .filter((x) => x !== p)
    .sort(
      (a, b) =>
        (a.category !== p.category) - (b.category !== p.category) ||
        Math.abs(posts.indexOf(a) - i) - Math.abs(posts.indexOf(b) - i),
    )
    .slice(0, 3);
  const initials = SITE.author
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const secs = p.sections
    .map(
      (s, n) =>
        `<section id="s${n}"><h2><span class="sn">${String(n + 1).padStart(2, "0")}</span><span>${esc(s.heading)}</span><a class="anc" href="#s${n}" aria-label="Link to this section">#</a></h2>${s.body ? `<p>${fmt(s.body)}</p>` : ""}${(s.blocks || []).map(renderBlock).join("")}</section>`,
    )
    .join("");
  const terms = p.terms?.length
    ? `<section class="gloss"><h2>Quick glossary</h2><dl>${p.terms.map((t) => `<div><dt>${esc(t.term)}</dt><dd>${fmt(t.meaning)}</dd></div>`).join("")}</dl></section>`
    : "";
  const check = p.quick_check?.length
    ? `<section class="check"><h2>Check your understanding</h2>${p.quick_check.map((q) => `<details><summary>${esc(q.question)}</summary><p>${fmt(q.answer)}</p></details>`).join("")}</section>`
    : "";
  const pn = (x, label) =>
    x
      ? `<a href="${link(x)}"><small>${label}</small><b>${esc(x.title)}</b></a>`
      : "<span></span>";

  box.innerHTML = `<header class="a-hero"><div class="w"><a class="back" href="index.html#notes">← All notes</a>
<p class="meta fu"><a href="${topicHref(p.category)}">${esc(p.category)}</a><span>${esc(p.read_time)}</span></p>
<h1 class="fu" style="--d:.05s">${esc(p.title)}</h1><p class="lede fu" style="--d:.1s">${esc(p.description)}</p>
<div class="byline fu" style="--d:.15s"><span class="avatar" aria-hidden="true">${esc(initials)}</span><span>By <b>${esc(SITE.author)}</b></span><time datetime="${esc(p.published)}">${esc(pretty(p.published))}</time><button class="copy-btn" id="copyBtn" type="button">${ICON.link}<span id="copyTxt" aria-live="polite">Copy link</span></button></div>
<div class="fu" style="--d:.2s">${cover(p, true)}</div></div></header>
<div class="w a-layout"><div class="prose"><p class="a-intro">${fmt(p.intro).replace(/^(\s*)([^\s<]+)/, '$1<span class="first-word">$2</span>')}</p>${secs}${terms}${check}
<aside class="takeaway"><b>The key takeaway</b><p>${fmt(p.takeaway)}</p></aside>
<aside class="store"><div><b>Want the full study version?</b><p>${esc(SITE.storeName)} has printable notes, templates and developer posters built for people learning this stuff.</p></div><a class="btn btn-lime" href="${esc(SITE.storeUrl)}/explore.html?cat=study">Browse ${esc(SITE.storeName)}</a></aside></div>
<aside class="toc"><b>In this note</b><ol>${p.sections.map((s, n) => `<li><a href="#s${n}">${esc(s.heading)}</a></li>`).join("")}</ol></aside></div>
<nav class="w pn" aria-label="More notes">${pn(older, "← Older note")}${pn(newer, "Newer note →")}</nav>
<section class="w more"><h2>Keep reading</h2><div class="grid">${related.map(card).join("")}</div></section>`;
  reveal(box);

  $("#copyBtn").addEventListener("click", async () => {
    const t = $("#copyTxt");
    try {
      await navigator.clipboard.writeText(url);
      t.textContent = "Link copied";
    } catch (e) {
      t.textContent = "Press Ctrl+C to copy";
    }
    setTimeout(() => (t.textContent = "Copy link"), 2000);
  });
  box.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    try {
      await navigator.clipboard.writeText(
        b.closest(".code").querySelector("code").textContent,
      );
      b.textContent = "Copied ✓";
    } catch (err) {
      b.textContent = "Select & copy";
    }
    setTimeout(() => (b.textContent = "Copy"), 1800);
  });

  // Reading progress bar and the active heading in the contents list.
  const bar = $("#bar");
  let tick = false;
  const progress = () => {
    const r = box.getBoundingClientRect();
    const total = r.height - innerHeight;
    bar.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0})`;
    tick = false;
  };
  addEventListener(
    "scroll",
    () => {
      if (!tick) {
        tick = true;
        requestAnimationFrame(progress);
      }
    },
    { passive: true },
  );
  progress();
  const links = $$(".toc a", box);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting)
            links.forEach((a) =>
              a.classList.toggle(
                "on",
                a.getAttribute("href") === "#" + en.target.id,
              ),
            );
        }),
      { rootMargin: "-20% 0px -70% 0px" },
    );
    $$(".prose section[id]", box).forEach((s) => io.observe(s));
  }
}
reveal();
