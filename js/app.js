/* app.js - shared UI + one controller per page.
   Each HTML page is a thin shell:
     <body data-page="home|notes|search|random|glossary|note|legal|404">
       <header id="site-header"></header><main id="main"></main><footer id="site-footer"></footer>
   Load order: data.js, art.js, blocks.js, search.js, random.js, app.js */
(() => {
  const P = window.Plainly;
  const { esc, inline, dots, art, url } = P;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LEVELS = ["Any", "Beginner", "Intermediate", "Advanced"];

  /* ---------- shared pieces ---------- */
  const NAV = [
    ["Notes", "index.html", ["home", "notes", "note"]],
    ["Search", "search.html", ["search"]],
    ["Random", "random.html", ["random"]],
    ["Glossary", "glossary.html", ["glossary"]],
  ];

  function header(page) {
    $("#site-header").innerHTML =
      `<div class="wrap header__inner"><a class="brand" href="index.html">Plainly<span aria-hidden="true">|</span>AR.dev</a>` +
      `<nav aria-label="Primary"><ul>${NAV.map(
        ([l, h, pages]) =>
          `<li><a href="${h}"${pages.includes(page) ? ' aria-current="page"' : ""}${h === "search.html" ? ' aria-keyshortcuts="/" title="Search (press /)"' : ""}>${l}</a></li>`,
      ).join("")}</ul></nav></div>`;
  }

  const MARK =
    '<svg class="mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="26" cy="27" r="19" fill="var(--blue)" style="mix-blend-mode:var(--blend)"/><circle cx="39" cy="38" r="19" fill="var(--orange)" style="mix-blend-mode:var(--blend)"/></svg>';

  // Follow links: add a URL to show a link. Empty ones are hidden.
  const FOLLOW = [
    ["Website", "https://ayushrathour.site"],
    ["GitHub", "https://github.com/ayush-rathour"],
    ["LinkedIn", "https://www.linkedin.com/in/ayushrathourrr"],
  ];

  function footer(data) {
    const el = $("#site-footer");
    if (!el) return;
    const newest = data && data.visible && data.visible[0];
    const updated = newest
      ? `<span>Last updated <time datetime="${newest.published}">${P.fmtFull(newest.published)}</time></span>`
      : "";
    const follow = FOLLOW.filter(([, h]) => h)
      .map(([l, h]) => `<li><a href="${h}" rel="noopener me">${l}</a></li>`)
      .join("");
    el.innerHTML =
      `<div class="wrap footer__inner"><div class="footer__about"><a class="footer__brand" href="index.html">${MARK}<span>Plainly<span aria-hidden="true">|</span>AR.dev</span></a>` +
      `<p>One topic per note, from DNS to design systems. Diagrams, a glossary and a quick check included.</p></div>` +
      `<p class="footer__credit">Built by Ayush Rathour<a href="https://ayushrathour.site" rel="noopener">ayushrathour.site</a></p></div>` +
      `<div class="wrap"><div class="footer__bar"><p class="footer__copy"><span>© ${new Date().getFullYear()} Plainly by Ayush Rathour</span>${updated}</p>` +
      `<nav aria-label="Footer"><ul class="footer__links"><li><a href="legal.html">Terms &amp; disclaimer</a></li><li><a href="legal.html#credits">Credits</a></li>` +
      (follow
        ? `<li class="footer__follow"><span>Follow</span><ul>${follow}</ul></li>`
        : "") +
      `</ul></nav></div></div>`;
  }

  /* ---------- glossary links ---------- */
  const tslug = (x) =>
    String(x)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const termId = (t) => `${t.slug}--${tslug(t.term)}`; // anchor of a term's row on glossary.html
  const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Marks the first mention of each of a note's terms; hover or tap shows its meaning (see glossPop).
  // Works on HTML that inline() already escaped; skips text inside <a> and <code>.
  function glossLinker(p) {
    const left = p.terms
      .filter((t) => t.term)
      .sort((a, b) => b.term.length - a.term.length) // "HTTPS" before "HTTP"
      .map((t) => {
        const acronym = /^[A-Z0-9/.]{2,6}$/.test(t.term); // DNS, CDN, CI/CD: match case exactly
        return {
          t,
          re: new RegExp(
            `(?<![\\w./-])${reEsc(esc(t.term))}${acronym ? "" : "(?:e?s)?"}(?![\\w-]|\\.\\w)`,
            acronym ? "" : "i",
          ),
        };
      });
    let skip = 0;
    return (html) => {
      if (!left.length) return html;
      return html
        .split(/(<[^>]+>)/)
        .map((seg) => {
          if (seg[0] === "<") {
            const m = /^<(\/?)(a|code)\b/i.exec(seg);
            if (m) skip += m[1] ? -1 : 1;
            return seg;
          }
          if (skip > 0 || !seg || !left.length) return seg;
          const hits = [];
          for (const e of left) {
            const m = e.re.exec(seg);
            if (!m) continue;
            const a = m.index,
              b = a + m[0].length;
            if (!hits.some((h) => a < h.b && b > h.a)) hits.push({ a, b, e });
          }
          if (!hits.length) return seg;
          hits.sort((x, y) => x.a - y.a);
          hits.forEach((h) => left.splice(left.indexOf(h.e), 1)); // link each term once per note
          let out = "",
            pos = 0;
          for (const h of hits) {
            out +=
              seg.slice(pos, h.a) +
              `<span class="gl" role="button" tabindex="0" aria-expanded="false" data-term="${esc(h.e.t.term)}" data-meaning="${esc(P.strip(h.e.t.meaning))}">${seg.slice(h.a, h.b)}</span>`;
            pos = h.b;
          }
          return out + seg.slice(pos);
        })
        .join("");
    };
  }

  const meta = (p) =>
    `<div class="meta"><span>${esc(p.level)}</span>${dots(p.level)}<span>${p.minutes} min</span></div>`;

  const card = (p, feature) =>
    `<a class="card${feature ? " card--feature" : ""}" href="${url.note(p.slug)}">` +
    `<div class="card__art">${art(p.theme, p.variant)}</div><div class="card__body"><h3>${esc(p.title)}</h3>` +
    `${feature ? `<p>${esc(p.intro)}</p>` : ""}${meta(p)}</div></a>`;

  const chips = (items, active) =>
    `<div class="chips" role="group">${items
      .map(
        ([v, label, n]) =>
          `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${v === active}">${esc(label)}${n != null ? ` <span class="chip__n">${n}</span>` : ""}</button>`,
      )
      .join("")}</div>`;

  const levelSelect = (cur) =>
    `<label class="select">Level: <select data-role="level">${LEVELS.map((l) => `<option${l === cur ? " selected" : ""}>${l}</option>`).join("")}</select></label>`;
  const catChips = (data, cur) => {
    const c = P.counts(data.visible);
    return chips(
      [["All", "All", c.All], ...P.categories.map((k) => [k, k, c[k]])],
      cur,
    );
  };
  const onChips = (root, fn) =>
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b || !root.contains(b)) return;
      $$(".chip", b.parentElement).forEach((x) =>
        x.setAttribute("aria-pressed", x === b),
      );
      fn(b.dataset.v);
    });
  const setMeta = (key, val, attr = "name") => {
    let m = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!m) {
      m = document.createElement("meta");
      m.setAttribute(attr, key);
      document.head.append(m);
    }
    m.content = val;
  };
  const clip = (s, n = 160) => {
    const t = P.strip(s).replace(/\s+/g, " ").trim();
    return t.length <= n
      ? t
      : t.slice(0, t.lastIndexOf(" ", n - 1)).replace(/[.,;:]$/, "") + "…";
  };
  const setTitle = (t, desc) => {
    const full = t ? `${t} - Plainly | AR.dev` : "Plainly | AR.dev";
    document.title = full;
    setMeta("og:title", full, "property");
    setMeta("twitter:title", full);
    if (desc) {
      const d = clip(desc);
      setMeta("description", d);
      setMeta("og:description", d, "property");
      setMeta("twitter:description", d);
    }
  };
  // canonical + og:url, only when served over http(s)
  const canonical = (page) => {
    if (!/^https?:$/.test(location.protocol)) return;
    const slug = page === "note" ? P.params().slug : "";
    const u =
      location.origin +
      location.pathname +
      (slug ? `?slug=${encodeURIComponent(slug)}` : "");
    let l = document.head.querySelector('link[rel="canonical"]');
    if (!l) {
      l = document.createElement("link");
      l.rel = "canonical";
      document.head.append(l);
    }
    l.href = u;
    setMeta("og:url", u, "property");
  };
  const empty = (msg, link) =>
    `<div class="empty"><p>${msg}</p>${link || ""}</div>`;

  /* ---------- home ---------- */
  function home(data) {
    const q = P.params();
    let cat = P.categories.includes(q.cat) ? q.cat : "All";
    $("#main").innerHTML =
      `<div class="wrap"><p class="lede">${data.visible.length} notes on how the web works, each one printed in its own two inks.</p>` +
      `${catChips(data, cat)}<div class="grid" id="grid"></div><p class="more"><a class="btn" href="notes.html${cat !== "All" ? `?cat=${cat}` : ""}" id="all">Browse all notes</a></p></div>`;
    const draw = () => {
      const list = P.filter(data.home, { category: cat }).slice(0, 9);
      $("#grid").innerHTML =
        list.map((p, i) => card(p, i === 0)).join("") ||
        empty("No notes in this topic yet.");
      $("#all").href = `notes.html${cat !== "All" ? `?cat=${cat}` : ""}`;
    };
    onChips($(".chips"), (v) => {
      cat = v;
      P.setParams({ cat: v === "All" ? "" : v });
      draw();
    });
    draw();
    setTitle("");
  }

  /* ---------- all notes (archive) ---------- */
  function notes(data) {
    const q = P.params();
    const st = {
      cat: P.categories.includes(q.cat) ? q.cat : "All",
      level: LEVELS.includes(q.level) ? q.level : "Any",
      sort: q.sort === "oldest" ? "oldest" : "newest",
    };
    $("#main").innerHTML =
      `<div class="wrap"><h1 class="h-hero">All notes <small>${data.visible.length} so far</small></h1>` +
      `<div class="toolbar">${catChips(data, st.cat)}<div class="toolbar__right">${levelSelect(st.level)}` +
      `<label class="select">Sort: <select data-role="sort"><option value="newest"${st.sort === "newest" ? " selected" : ""}>Newest first</option><option value="oldest"${st.sort === "oldest" ? " selected" : ""}>Oldest first</option></select></label></div></div>` +
      `<div id="list"></div></div>`;
    const draw = () => {
      let list = P.filter(data.visible, { category: st.cat, level: st.level });
      if (st.sort === "oldest") list = [...list].reverse();
      $("#list").innerHTML =
        P.groupByMonth(list)
          .map(
            (g) =>
              `<section class="month"><h2>${g.label}</h2><ul class="rows">${g.notes
                .map(
                  (p) =>
                    `<li><a class="row" href="${url.note(p.slug)}"><time datetime="${p.published}">${P.fmtDay(p.published)}</time><span class="row__art">${art(p.theme, p.variant)}</span>` +
                    `<span class="row__title">${esc(p.short)}</span><span class="row__meta">${esc(p.level)} ${dots(p.level)} <span>${p.minutes} min</span></span></a></li>`,
                )
                .join("")}</ul></section>`,
          )
          .join("") ||
        empty(
          "No notes match these filters.",
          '<a class="btn" href="notes.html">Clear filters</a>',
        );
    };
    onChips($(".chips"), (v) => {
      st.cat = v;
      P.setParams({ cat: v === "All" ? "" : v });
      draw();
    });
    $("[data-role=level]").addEventListener("change", (e) => {
      st.level = e.target.value;
      P.setParams({ level: st.level === "Any" ? "" : st.level });
      draw();
    });
    $("[data-role=sort]").addEventListener("change", (e) => {
      st.sort = e.target.value;
      P.setParams({ sort: st.sort === "newest" ? "" : st.sort });
      draw();
    });
    draw();
    setTitle("All notes");
  }

  /* ---------- search ---------- */
  const ICON =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="2.4"/></svg>';

  function search(data) {
    const q = P.params();
    const st = {
      q: q.q || "",
      tab: ["notes", "terms"].includes(q.tab) ? q.tab : "all",
      level: LEVELS.includes(q.level) ? q.level : "Any",
    };
    $("#main").innerHTML =
      `<div class="wrap"><form class="searchbar" role="search" onsubmit="return false">${ICON}<label class="sr" for="q">Search notes and glossary</label>` +
      `<input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="Search" value="${esc(st.q)}"><button type="button" class="btn" id="clear">Clear</button></form>` +
      `<div class="toolbar" id="bar"></div><div id="out" aria-live="polite"></div></div>`;
    const input = $("#q");
    let res;
    const noteLi = (r) =>
      `<li><a class="res" href="${url.note(r.post.slug)}"><span class="res__art">${art(r.post.theme, r.post.variant)}</span><span class="res__body"><h3>${esc(r.post.title)}</h3>` +
      `${r.snippet ? `<p>${P.search.mark(r.snippet, st.q)}</p>` : ""}${meta(r.post)}</span></a></li>`;
    const termLi = (t) =>
      `<li class="term"><h3>${P.search.mark(t.term, st.q)}</h3><p>${P.search.mark(t.meaning, st.q)}</p><a class="from" href="${url.note(t.slug)}">In ${esc(t.post.short)}</a></li>`;
    const draw = () => {
      res = P.search.run(data, st.q, { level: st.level });
      const n = res.notes.length,
        t = res.terms.length;
      $("#bar").innerHTML =
        chips(
          [
            ["all", "Everything", n + t],
            ["notes", "Notes", n],
            ["terms", "Glossary", t],
          ],
          st.tab,
        ) + levelSelect(st.level);
      onChips($("#bar .chips"), (v) => {
        st.tab = v;
        P.setParams({ tab: v === "all" ? "" : v });
        draw();
      });
      $("#bar [data-role=level]").addEventListener("change", (e) => {
        st.level = e.target.value;
        P.setParams({ level: st.level === "Any" ? "" : st.level });
        draw();
      });
      if (!st.q.trim()) {
        $("#bar").hidden = true;
        $("#out").innerHTML = empty(
          `Type a word to search ${data.visible.length} notes and ${data.terms.length} terms.`,
        );
        return;
      }
      $("#bar").hidden = false;
      if (!n && !t) {
        $("#out").innerHTML = empty(
          `Nothing matches “${esc(st.q)}”. Try a shorter word, or clear the level filter.`,
          '<a class="btn" href="notes.html">Browse all notes</a>',
        );
        return;
      }
      const showN = st.tab !== "terms",
        showT = st.tab !== "notes";
      $("#out").innerHTML =
        `<div class="results results--${st.tab}">` +
        (showN
          ? `<section><h2>Notes</h2>${n ? `<ol class="res-list">${res.notes.map(noteLi).join("")}</ol>` : '<p class="muted">No notes match.</p>'}</section>`
          : "") +
        (showT
          ? `<section><h2>Glossary</h2>${t ? `<ol class="term-list">${res.terms.map(termLi).join("")}</ol>` : '<p class="muted">No terms match.</p>'}</section>`
          : "") +
        "</div>";
    };
    let timer;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        st.q = input.value;
        P.setParams({ q: st.q });
        draw();
      }, 100);
    });
    $("#clear").addEventListener("click", () => {
      input.value = "";
      st.q = "";
      P.setParams({ q: "" });
      draw();
      input.focus();
    });
    draw();
    input.focus();
    setTitle("Search");
  }

  /* ---------- random ---------- */
  function random(data) {
    const r = P.random.create(data);
    const topics = ["Any topic", ...P.categories];
    let topic = "Any topic";
    $("#main").innerHTML =
      `<div class="wrap"><div id="pick"></div><div class="random__foot"><div class="seen" id="seen"></div>${chips(
        topics.map((t) => [t, t]),
        topic,
      )}</div></div>`;
    const draw = () => {
      const p = r.current;
      if (!p) {
        $("#pick").innerHTML = empty("No notes in this topic yet.");
        $("#seen").innerHTML = "";
        return;
      }
      const qz = r.quiz(p);
      $("#pick").innerHTML =
        `<article class="pick"><div class="pick__art"><div class="frame">${art(p.theme, p.variant)}</div></div><div class="pick__text">` +
        `<p class="kicker">${esc(p.kicker)}</p><h1>${esc(p.title)}</h1>${meta(p)}<p class="lede">${esc(p.intro)}</p>` +
        `<div class="actions"><a class="btn btn--solid" href="${url.note(p.slug)}">Read this note</a><button type="button" class="btn" id="shuffle">Shuffle again</button></div>` +
        (qz
          ? `<section class="quick"><h2>Quick check</h2><p>${esc(qz.question)}</p><button type="button" class="btn" id="reveal" aria-expanded="false" aria-controls="ans">Show answer</button><p id="ans" hidden>${esc(qz.answer)}</p></section>`
          : "") +
        "</div></article>";
      const seen = r.seen();
      $("#seen").innerHTML = seen.length
        ? `<span class="seen__label">Seen this session</span>${seen.map((s) => `<button type="button" class="thumb" data-slug="${esc(s.slug)}" aria-label="Show ${esc(s.short)} again">${art(s.theme, s.variant)}</button>`).join("")}`
        : "";
      document.title = `Random - Plainly | AR.dev`;
    };
    $("#main").addEventListener("click", (e) => {
      if (e.target.closest("#shuffle")) {
        r.pick(topic);
        draw();
        $("#shuffle")?.focus();
      } else if (e.target.closest("#reveal")) {
        const b = $("#reveal"),
          a = $("#ans");
        const open = a.hidden;
        a.hidden = !open;
        b.setAttribute("aria-expanded", open);
        b.textContent = open ? "Hide answer" : "Show answer";
      } else if (e.target.closest(".thumb")) {
        r.show(e.target.closest(".thumb").dataset.slug);
        draw();
      }
    });
    onChips($(".random__foot .chips"), (v) => {
      topic = v;
      r.pick(topic);
      draw();
    });
    r.pick(topic);
    draw();
  }

  /* ---------- glossary (glossary.html) ---------- */
  function glossary(data) {
    $("#main").innerHTML =
      `<div class="wrap"><h1 class="h-hero">Glossary <small>${data.terms.length} terms so far</small></h1>` +
      `<div class="searchbar searchbar--small">${ICON}<label class="sr" for="tq">Filter glossary</label><input id="tq" type="search" placeholder="Filter glossary" autocomplete="off"></div><div id="tlist"></div></div>`;
    const draw = (f) => {
      const ql = f.trim().toLowerCase();
      const list = data.terms.filter(
        (t) => !ql || `${t.term} ${t.meaning}`.toLowerCase().includes(ql),
      );
      const groups = {};
      list.forEach((t) => {
        const k = /[a-z]/i.test(t.term[0]) ? t.term[0].toUpperCase() : "#";
        (groups[k] ||= []).push(t);
      });
      $("#tlist").innerHTML =
        Object.keys(groups)
          .sort()
          .map(
            (k) =>
              `<section class="letter"><h2>${k}</h2><dl>${groups[k]
                .map(
                  (t) =>
                    `<div id="${esc(termId(t))}"><dt>${esc(t.term)}</dt><dd>${esc(t.meaning)} <a class="from" href="${url.note(t.slug)}">In ${esc(data.bySlug[t.slug].short)}</a></dd></div>`,
                )
                .join("")}</dl></section>`,
          )
          .join("") || empty(`No terms match “${esc(f)}”.`);
    };
    $("#tq").addEventListener("input", (e) => draw(e.target.value));
    draw("");
    // arriving from a linked term in a note: scroll to its row and mark it
    const jump = () => {
      const el =
        location.hash &&
        document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!el) return;
      $$(".is-target").forEach((x) => x.classList.remove("is-target"));
      el.classList.add("is-target");
      el.scrollIntoView({ block: "center", behavior: "instant" });
    };
    jump();
    document.fonts?.ready.then(jump);
    window.addEventListener("hashchange", jump);
    setTitle("Glossary");
  }

  /* ---------- note ---------- */
  function note(data) {
    const p = data.bySlug[P.params().slug];
    if (!p || p.published > data.today) {
      $("#main").innerHTML =
        `<div class="wrap">${empty("That note doesn't exist yet.", '<a class="btn" href="notes.html">Browse all notes</a>')}</div>`;
      setTitle("Not found");
      return;
    }
    const { newer, older } = P.neighbours(data, p.slug);
    const gloss = glossLinker(p);
    const body = p.sections
      .map(
        (s, i) =>
          `<section class="sec" id="s${i + 1}"><h2>${esc(s.heading)}</h2>` +
          (s.body
            ? String(s.body)
                .split(/\n{2,}/)
                .map((t) => `<p>${gloss(inline(t))}</p>`)
                .join("")
            : "") +
          P.blocks.renderAll(s.blocks) +
          "</section>",
      )
      .join("");
    const pg = (n, dir) =>
      n
        ? `<a class="pager__${dir}" href="${url.note(n.slug)}"><span>${dir === "older" ? "Older note" : "Newer note"}</span>${esc(n.title)}</a>`
        : "<span></span>";
    $("#main").innerHTML =
      `<article class="wrap note"><div class="progress" aria-hidden="true"><span></span></div><header class="note__head"><div class="note__headtext"><p class="kicker">${esc(p.kicker)}</p><h1>${esc(p.title)}</h1>` +
      `<div class="meta">${esc(p.category)} ${meta(p)} <time datetime="${p.published}">${P.fmtFull(p.published)}</time></div><p class="lede">${esc(p.intro)}</p></div>` +
      `<div class="note__art"><div class="frame">${art(p.theme, p.variant)}</div></div></header>` +
      `<div class="note__layout"><nav class="toc" aria-label="In this note"><h2>In this note</h2><button type="button" class="toc__toggle" aria-expanded="false" aria-controls="toc-list"><span class="toc__now">In this note</span></button><ol id="toc-list">${p.sections.map((s, i) => `<li><a href="#s${i + 1}">${esc(s.heading)}</a></li>`).join("")}</ol></nav>` +
      `<div class="note__body">${body}<aside class="takeaway"><h2>Takeaway</h2><p>${inline(p.takeaway)}</p></aside>` +
      (p.terms.length
        ? `<section class="note__terms"><h2>Terms in this note</h2><dl>${p.terms.map((t) => `<div><dt>${esc(t.term)}</dt><dd>${esc(t.meaning)}</dd></div>`).join("")}</dl></section>`
        : "") +
      (p.quick_check.length
        ? `<section class="note__quick"><h2>Quick check</h2>${p.quick_check.map((q) => `<details><summary>${esc(q.question)}</summary><p>${esc(q.answer)}</p></details>`).join("")}</section>`
        : "") +
      `<nav class="pager" aria-label="More notes">${pg(older, "older")}${pg(newer, "newer")}</nav></div></div></article>`;
    setTitle(p.title, p.description);
    setMeta("og:type", "article", "property");
    setMeta("article:published_time", p.published, "property");
    reading();
    glossPop();
  }

  /* hover (mouse), tap (touch) or Enter (keyboard) on a term shows its meaning in place */
  function glossPop() {
    if (!$(".gl")) return;
    const pop = document.createElement("div");
    pop.id = "gloss-pop";
    pop.className = "gloss-pop";
    pop.setAttribute("role", "tooltip");
    pop.hidden = true;
    const name = document.createElement("strong"),
      text = document.createElement("span");
    pop.append(name, text);
    document.body.append(pop);
    let cur = null,
      pinned = false,
      timer;

    const hide = () => {
      clearTimeout(timer);
      if (!cur) return;
      cur.removeAttribute("aria-describedby");
      cur.setAttribute("aria-expanded", "false");
      pop.hidden = true;
      cur = null;
      pinned = false;
    };
    const place = (el) => {
      const rects = el.getClientRects(),
        first = rects[0],
        last = rects[rects.length - 1],
        gap = 10,
        m = 12,
        w = pop.offsetWidth,
        h = pop.offsetHeight;
      const below =
        last.bottom + gap + h <= window.innerHeight - m ||
        first.top - gap - h < m;
      const r = below ? last : first;
      pop.style.left = `${Math.min(Math.max(m, r.left + r.width / 2 - w / 2), window.innerWidth - w - m)}px`;
      pop.style.top = `${below ? r.bottom + gap : r.top - gap - h}px`;
    };
    const show = (el) => {
      clearTimeout(timer);
      if (cur && cur !== el) hide();
      cur = el;
      name.textContent = el.dataset.term;
      text.textContent = el.dataset.meaning;
      pop.hidden = false;
      place(el);
      el.setAttribute("aria-describedby", "gloss-pop");
      el.setAttribute("aria-expanded", "true");
    };
    const toggle = (el) =>
      cur === el && pinned ? hide() : (show(el), (pinned = true));
    const term = (e) => e.target instanceof Element && e.target.closest(".gl");

    document.addEventListener("pointerover", (e) => {
      const el = term(e);
      if (el && e.pointerType === "mouse" && !pinned) show(el);
    });
    document.addEventListener("pointerout", (e) => {
      const el = term(e);
      if (
        el &&
        e.pointerType === "mouse" &&
        !pinned &&
        !el.contains(e.relatedTarget)
      )
        timer = setTimeout(hide, 100);
    });
    document.addEventListener("click", (e) => {
      const el = term(e);
      el ? toggle(el) : hide();
    });
    document.addEventListener("keydown", (e) => {
      const el = term(e);
      if (el && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        toggle(el);
      } else if (e.key === "Escape") hide();
    });
    document.addEventListener("focusin", (e) => {
      const el = term(e);
      if (el && el.matches(":focus-visible") && !pinned) show(el);
    });
    document.addEventListener("focusout", (e) => {
      if (term(e) && !pinned) hide();
    });
    // keep the popover attached to its term while the page scrolls; close it once the term leaves the screen
    const follow = () => {
      if (!cur) return;
      const r = cur.getBoundingClientRect();
      r.bottom < 0 || r.top > window.innerHeight ? hide() : place(cur);
    };
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
  }

  /* reading progress bar + contents list that follows you down the note
     (desktop: sticky sidebar; small screens: sticky bar that opens the list) */
  function reading() {
    const art = $(".note"),
      bar = $(".progress span"),
      toc = $(".toc");
    if (!art || !bar || !toc) return;
    const secs = $$(".sec"),
      links = $$("ol a", toc),
      now = $(".toc__now", toc),
      toggle = $(".toc__toggle", toc),
      idle = now.textContent;
    let queued = false,
      cur = -2;
    const update = () => {
      queued = false;
      const r = art.getBoundingClientRect(),
        total = r.height - window.innerHeight;
      bar.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0})`;
      let i = -1;
      secs.forEach((s, k) => {
        if (s.getBoundingClientRect().top <= 140) i = k;
      });
      if (i === cur) return;
      cur = i;
      links.forEach((a, k) =>
        k === i
          ? a.setAttribute("aria-current", "location")
          : a.removeAttribute("aria-current"),
      );
      now.textContent = i < 0 ? idle : secs[i].querySelector("h2").textContent;
    };
    const queue = () =>
      queued || ((queued = true), requestAnimationFrame(update));
    const close = () => {
      toc.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };
    toggle.addEventListener("click", () =>
      toggle.setAttribute("aria-expanded", toc.classList.toggle("is-open")),
    );
    toc.addEventListener("click", (e) => e.target.closest("ol a") && close());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && toc.classList.contains("is-open")) {
        close();
        toggle.focus();
      }
    });
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    document.fonts?.ready.then(queue);
    update();
  }

  /* ---------- copy button on code blocks ---------- */
  document.addEventListener("click", (e) => {
    const btn = e.target instanceof Element && e.target.closest(".code__copy");
    if (!btn) return;
    const text = btn.closest(".blk-code").querySelector("code").textContent;
    const done = () => {
      btn.classList.add("is-done");
      btn.setAttribute("aria-label", "Copied");
      clearTimeout(btn._t);
      btn._t = setTimeout(() => {
        btn.classList.remove("is-done");
        btn.setAttribute("aria-label", "Copy code");
      }, 1600);
    };
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      try {
        document.execCommand("copy") && done();
      } catch {}
      ta.remove();
    };
    navigator.clipboard?.writeText
      ? navigator.clipboard.writeText(text).then(done, fallback)
      : fallback();
  });

  /* ---------- press "/" to search ---------- */
  document.addEventListener("keydown", (e) => {
    if (
      e.key !== "/" ||
      e.defaultPrevented ||
      e.isComposing ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    if (
      e.target instanceof Element &&
      e.target.closest(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
      )
    )
      return;
    e.preventDefault();
    const q = $("#q");
    if (q) {
      q.focus();
      q.select();
    } else location.href = "search.html";
  });

  /* ---------- 404 ---------- */
  function notFound() {
    const path = location.pathname + location.search;
    $("#main").innerHTML =
      `<div class="wrap nf"><div class="nf__num" aria-hidden="true"><span class="nf__ink nf__ink--blue">404</span><span class="nf__ink nf__ink--orange">404</span></div>` +
      `<div class="nf__text"><h1>That page doesn't exist.</h1><p class="lede">The link may be old, or the address may have a typo. Every note is still in the archive.</p>` +
      `<p class="nf__path">You asked for <code>${esc(path)}</code></p>` +
      `<div class="nf__actions"><a class="btn btn--solid" href="notes.html">Browse all notes</a><a class="btn" href="search.html">Search</a><a class="btn" href="random.html">Random note</a></div></div></div>`;
    setTitle("Page not found");
  }

  /* ---------- legal: text is static; only the "last updated" date follows the newest note ---------- */
  function legalPage(data) {
    const newest = data.visible[0],
      el = $("#legal-updated");
    if (!newest || !el) return;
    el.dateTime = newest.published;
    el.textContent = P.fmtFull(newest.published);
  }

  /* ---------- boot ---------- */
  const PAGES = {
    home,
    notes,
    search,
    random,
    glossary,
    note,
    legal: legalPage,
  }; // legal.html text is static
  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    header(page);
    if (page === "404") {
      notFound();
      footer();
      return;
    }
    canonical(page);
    P.load()
      .then((data) => {
        (PAGES[page] || home)(data);
        footer(data);
      })
      .catch((err) => {
        footer();
        if (page === "legal") return console.error(err); // legal.html is static: keep its text
        $("#main").innerHTML =
          `<div class="wrap">${empty("The notes couldn't be loaded. If you opened this file directly, serve the folder instead, for example with <code>python3 -m http.server</code>.")}</div>`;
        console.error(err);
      });
  });
})();
