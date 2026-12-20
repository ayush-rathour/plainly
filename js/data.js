/* data.js - loads posts.json and exposes helpers on window.Plainly */
(() => {
  const P = (window.Plainly = window.Plainly || {});
  const LEVELS = { Beginner: 1, Intermediate: 2, Advanced: 3 };
  const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const CATEGORIES = ["Development", "Technology", "Design", "Security", "AI"];

  // Home grid order in the mockup is curated, not chronological.
  const HOME_ORDER = [
    "how-the-internet-works",
    "git-vs-github",
    "ui-vs-ux",
    "cybersecurity-basics-staying-safe-online",
    "how-ai-language-models-work",
    "what-is-a-database-how-data-is-stored",
    "machine-learning-basics",
    "passwords-passkeys-password-managers",
    "wireframes-prototypes-and-mockups",
    "html-css-javascript-how-websites-are-built",
    "apis-explained-how-applications-communicate",
    "phishing-and-social-engineering",
    "why-ai-makes-things-up",
    "docker-containers-explained",
    "responsive-design-one-site-every-screen",
    "https-tls-what-the-padlock-means",
  ];

  // The archive uses shorter titles; the rest are derived by dropping the subtitle.
  const SHORT = {
    "web-performance-why-pages-feel-slow":
      "Web Performance: Why Pages Feel Slow",
    "how-ai-language-models-work":
      "How AI Language Models Work (Without the Math)",
  };

  /* ---------- text helpers ---------- */
  P.esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  // **bold** and `code` inside otherwise plain strings
  P.inline = (s) =>
    P.esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.+?)`/g, "<code>$1</code>");
  P.strip = (s) =>
    String(s ?? "")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/`(.+?)`/g, "$1");
  P.levelNum = (l) => LEVELS[l] || 1;
  P.dots = (l) => {
    const n = P.levelNum(l);
    return `<span class="dots" role="img" aria-label="${P.esc(l)}">${"●".repeat(n)}${"○".repeat(3 - n)}</span>`;
  };
  P.url = {
    note: (slug) => `note.html?slug=${encodeURIComponent(slug)}`,
    search: (q) => `search.html?q=${encodeURIComponent(q)}`,
  };
  const pad = (n) => String(n).padStart(2, "0");
  const parts = (iso) => iso.split("-").map(Number); // [y, m, d]
  P.fmtDay = (iso) => {
    const [, m, d] = parts(iso);
    return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
  };
  P.fmtMonth = (iso) => {
    const [y, m] = parts(iso);
    return `${MONTHS[m - 1]} ${y}`;
  };
  P.fmtFull = (iso) => {
    const [y, m, d] = parts(iso);
    return `${d} ${MONTHS[m - 1]} ${y}`;
  };

  /* ---------- "today", overridable with ?asof=YYYY-MM-DD for previewing scheduled notes ---------- */
  P.today = () => {
    const q = new URLSearchParams(location.search).get("asof");
    if (/^\d{4}-\d{2}-\d{2}$/.test(q || "")) return q;
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  /* ---------- normalise ---------- */
  const words = (s) => (String(s).match(/\S+/g) || []).length;
  function textWords(p) {
    let n = words(p.intro) + words(p.takeaway);
    for (const s of p.sections) {
      n += words(s.body || "");
      for (const b of s.blocks || []) {
        if (b.type === "code") continue;
        n += words(
          JSON.stringify(b.t || b.items || b.left || b.steps || b.rows || ""),
        );
      }
    }
    return n;
  }

  function normalise(raw) {
    const byTheme = {};
    return raw.map((p) => {
      const i = (byTheme[p.theme] = (byTheme[p.theme] ?? -1) + 1); // nth note in its theme → art variant
      return {
        ...p,
        level: p.difficulty,
        variant: Number.isInteger(p.art) ? p.art : i, // "art": n in posts.json picks artwork n for the theme
        minutes: p.minutes || Math.max(1, Math.round(textWords(p) / 240)), // tune WPM to match the mockups
        short: SHORT[p.slug] || p.title.split(":")[0].trim(),
        terms: (p.terms || []).map((t) => ({
          ...t,
          slug: p.slug,
          noteTitle: p.title,
        })),
        quick_check: p.quick_check || [],
      };
    });
  }

  /* ---------- load once ---------- */
  let cache;
  P.load = () =>
    cache ||
    (cache = fetch("posts.json")
      .then((r) => {
        if (!r.ok) throw new Error("Could not load posts.json");
        return r.json();
      })
      .then((raw) => {
        const all = normalise(raw);
        const today = P.today();
        const visible = all
          .filter((p) => p.published <= today)
          .sort((a, b) => b.published.localeCompare(a.published));
        const bySlug = Object.fromEntries(all.map((p) => [p.slug, p]));
        const terms = visible
          .flatMap((p) => p.terms)
          .sort((a, b) =>
            a.term.localeCompare(b.term, "en", { sensitivity: "base" }),
          );
        const rank = (s) => {
          const i = HOME_ORDER.indexOf(s);
          return i < 0 ? 99 : i;
        };
        const home = [...visible].sort(
          (a, b) =>
            rank(a.slug) - rank(b.slug) ||
            b.published.localeCompare(a.published),
        );
        return {
          all,
          visible,
          bySlug,
          terms,
          home,
          scheduled: all.length - visible.length,
          today,
        };
      }));

  /* ---------- queries ---------- */
  P.categories = CATEGORIES;
  P.counts = (list) => {
    const c = { All: list.length };
    CATEGORIES.forEach(
      (k) => (c[k] = list.filter((p) => p.category === k).length),
    );
    return c;
  };
  P.filter = (list, { category = "All", level = "Any" } = {}) =>
    list.filter(
      (p) =>
        (category === "All" || p.category === category) &&
        (level === "Any" || p.level === level),
    );
  P.groupByMonth = (list) => {
    const out = [];
    for (const p of list) {
      const label = P.fmtMonth(p.published);
      let g = out[out.length - 1];
      if (!g || g.label !== label) out.push((g = { label, notes: [] }));
      g.notes.push(p);
    }
    return out;
  };
  P.neighbours = (data, slug) => {
    const i = data.visible.findIndex((p) => p.slug === slug); // visible is newest-first
    return {
      newer: data.visible[i - 1] || null,
      older: data.visible[i + 1] || null,
    };
  };

  /* ---------- URL state (filters survive reload and sharing) ---------- */
  P.params = () => Object.fromEntries(new URLSearchParams(location.search));
  P.setParams = (obj) => {
    const q = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(obj))
      v === "" || v == null ? q.delete(k) : q.set(k, v);
    history.replaceState(
      null,
      "",
      `${location.pathname}${q.toString() ? "?" + q : ""}`,
    );
  };
})();
