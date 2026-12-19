/* search.js - searches notes (title, copy, blocks, terms) and glossary terms.
   Word-level matching with light stemming + a small synonym map, so "cache"
   finds "caching" and "copies". P.search.run(data, query, { level }) */
(() => {
  const P = (window.Plainly = window.Plainly || {});
  const { esc, strip } = P;

  // Keys and values are stems. Extend freely.
  const SYN = {
    cach: ["copi", "copy"],
    fast: ["speed", "perform"],
    speed: ["fast", "perform", "latenc"],
    secur: ["safe", "privacy", "encrypt"],
    safe: ["secur"],
    bug: ["debug"],
    debug: ["bug"],
    style: ["css"],
    page: ["website"],
    layout: ["responsive"],
  };

  const stem = (w) => {
    w = w.toLowerCase();
    return w.length > 4 ? w.replace(/(ing|ed|es|s|e|y)$/, "") : w;
  };
  const WORD = /([\p{L}\p{N}]+)/u;
  const wordsOf = (t) => String(t).match(/[\p{L}\p{N}]+/gu) || [];

  function tokens(q) {
    return String(q || "")
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => {
        const s = stem(t);
        return [s, ...(SYN[s] || [])];
      });
  }
  const wordHits = (w, alts) => {
    const sw = stem(w);
    return alts.some((a) => sw.startsWith(a));
  };
  const direct = (w, alts) => stem(w).startsWith(alts[0]); // synonyms never qualify a result, they only help highlight and snippets
  // how many tokens does this text satisfy?
  const score = (text, toks) => {
    const ws = wordsOf(text);
    return toks.filter((alts) => ws.some((w) => wordHits(w, alts))).length;
  };

  function mark(text, q) {
    const toks = tokens(q);
    const t = strip(text);
    if (!toks.length) return esc(t);
    return t
      .split(WORD)
      .map((part, i) =>
        i % 2 && toks.some((alts) => wordHits(part, alts))
          ? `<mark>${esc(part)}</mark>`
          : esc(part),
      )
      .join("");
  }

  // Collect every readable string in a block (not code, not type labels).
  const SKIP = new Set([
    "type",
    "kind",
    "code",
    "file",
    "lang",
    "vertical",
    "unit",
  ]);
  function strings(v, out = []) {
    if (typeof v === "string") out.push(strip(v));
    else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
    else if (v && typeof v === "object")
      for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) strings(x, out);
    return out;
  }

  const indexCache = new WeakMap();
  function chunksOf(p) {
    if (indexCache.has(p)) return indexCache.get(p);
    // w = ranking weight, snip = may be shown as the result snippet (in priority order)
    const c = [
      { t: p.title, w: 10, q: 1 },
      { t: p.kicker, w: 2, q: 1 },
      { t: p.description, w: 4, snip: 1, q: 1 },
      { t: p.intro, w: 3, snip: 2, q: 1 },
      { t: p.takeaway, w: 2, snip: 3 },
    ];
    p.terms.forEach((x) =>
      c.push({ t: `${x.term}. ${x.meaning}`, w: 3, snip: 5 }),
    );
    p.sections.forEach((s) => {
      c.push({ t: s.heading, w: 3, snip: 4, q: 1 });
      if (s.body) c.push({ t: strip(s.body), w: 1, snip: 6 });
      (s.blocks || []).forEach((b) =>
        strings(b).forEach((t) => c.push({ t, w: 1, snip: 7, q: 1 })),
      );
    });
    indexCache.set(p, c);
    return c;
  }

  function excerpt(text, toks) {
    if (text.length <= 170) return text;
    const ws = [...text.matchAll(/[\p{L}\p{N}]+/gu)].find((m) =>
      toks.some((alts) => wordHits(m[0], alts)),
    );
    const at = ws ? ws.index : 0;
    const start = Math.max(0, at - 60);
    const cut = text.slice(start, start + 170).trim();
    return (start ? "… " : "") + cut + (start + 170 < text.length ? " …" : "");
  }

  function run(data, q, { level = "Any" } = {}) {
    const toks = tokens(q);
    if (!toks.length) return { query: q, notes: [], terms: [] };
    const ok = (p) => level === "Any" || p.level === level;

    const notes = [];
    for (const p of data.visible.filter(ok)) {
      const chunks = chunksOf(p);
      const found = new Set();
      let total = 0;
      let best = null;
      for (const ch of chunks) {
        const n = score(ch.t, toks);
        if (!n) continue;
        total += ch.w * n;
        if (ch.q)
          toks.forEach((alts, i) => {
            if (wordsOf(ch.t).some((w) => direct(w, alts))) found.add(i);
          });
        const dn = toks.filter((alts) =>
          wordsOf(ch.t).some((w) => direct(w, alts)),
        ).length; // snippets must contain a real match
        if (
          ch.snip &&
          dn &&
          (!best || dn > best.dn || (dn === best.dn && ch.snip < best.snip))
        )
          best = { ...ch, n, dn };
      }
      if (found.size === toks.length)
        notes.push({
          post: p,
          score: total,
          snippet: best ? excerpt(best.t, toks) : "",
        });
    }
    notes.sort(
      (a, b) =>
        b.score - a.score || b.post.published.localeCompare(a.post.published),
    );

    const terms = data.terms
      .filter(
        (t) =>
          ok(data.bySlug[t.slug]) &&
          toks.every((alts) => wordsOf(t.term).some((w) => direct(w, alts))),
      )
      .map((t) => ({ ...t, nameHit: true, post: data.bySlug[t.slug] }))
      .sort((a, b) => b.nameHit - a.nameHit || a.term.localeCompare(b.term));

    return { query: q, notes, terms };
  }

  P.search = { run, mark, tokens };
})();
