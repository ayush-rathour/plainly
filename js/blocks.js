/* blocks.js - turns a section's `blocks` into HTML.
   Types: p, callout, code, table, checklist, compare, flow, layers, timeline,
          stats, bars, donut, line, sequence, gitgraph, er.
   Diagrams are inline SVG using theme tokens; markup hooks are the .blk-* classes. */
(() => {
  const P = (window.Plainly = window.Plainly || {});
  const { esc, inline } = P;
  const INKS = ["blue", "orange", "teal", "purple", "pink", "yellow"];
  const ink = (i) => `var(--${INKS[i % INKS.length]})`;
  let uid = 0;

  const fig = (type, title, body, caption) =>
    `<figure class="blk blk-${type}">${title ? `<figcaption class="blk__title">${inline(title)}</figcaption>` : ""}${body}` +
    `${caption ? `<p class="blk__caption">${inline(caption)}</p>` : ""}</figure>`;
  const scroll = (html, label) =>
    `<div class="blk__scroll" tabindex="0" role="group" aria-label="${esc(label)}">${html}</div>`;
  const wrap = (text, n = 13) => {
    // split into at most two lines
    const w = String(text).split(" ");
    const out = [""];
    for (const x of w) {
      const l = out[out.length - 1];
      l && (l + " " + x).length > n && out.length < 2
        ? out.push(x)
        : (out[out.length - 1] = (l ? l + " " : "") + x);
    }
    return out.map((s) => (s.length > n + 3 ? s.slice(0, n + 2) + "…" : s));
  };

  const R = {
    p: (b) => `<p>${inline(b.t)}</p>`,

    callout: (b) =>
      `<aside class="blk blk-callout callout--${esc(b.kind || "note")}" role="note">` +
      `${b.title ? `<strong class="callout__title">${inline(b.title)}</strong>` : ""}<p>${inline(b.t)}</p></aside>`,

    code: (b) =>
      `<figure class="blk blk-code"><div class="code__bar"><span>${esc(b.file || b.lang || "code")}</span>` +
      `<span class="code__tools">${b.lang && b.file ? `<span class="code__lang">${esc(b.lang)}</span>` : ""}<button type="button" class="code__copy" aria-label="Copy code"><svg class="i-copy" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 15V4h11" fill="none" stroke="currentColor" stroke-width="2"/></svg><svg class="i-done" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button></span></div>` +
      `<pre tabindex="0"><code>${esc(b.code)}</code></pre>${b.caption ? `<p class="blk__caption">${inline(b.caption)}</p>` : ""}</figure>`,

    table: (b) =>
      fig(
        "table",
        b.title,
        scroll(
          `<table><thead><tr>${b.head.map((h) => `<th scope="col">${inline(h)}</th>`).join("")}</tr></thead><tbody>` +
            b.rows
              .map(
                (r) =>
                  `<tr>${r.map((c, i) => (i ? `<td>${inline(c)}</td>` : `<th scope="row">${inline(c)}</th>`)).join("")}</tr>`,
              )
              .join("") +
            "</tbody></table>",
          b.title || "Table",
        ),
        b.caption,
      ),

    checklist: (b) =>
      `<ul class="blk blk-checklist">${b.items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>`,

    compare: (b) =>
      fig(
        "compare",
        "",
        `<div class="compare">${[b.left, b.right]
          .map(
            (s, i) =>
              `<section class="compare__side compare__side--${i ? "b" : "a"}"><h4>${inline(s.title)}</h4><ul>${s.items.map((x) => `<li>${inline(x)}</li>`).join("")}</ul></section>`,
          )
          .join("")}</div>`,
        b.caption,
      ),

    flow: (b) =>
      fig(
        "flow",
        b.title,
        `<ol class="flow${b.vertical ? " flow--vertical" : ""}">${b.steps
          .map(
            ([h, t], i) =>
              `<li style="--ink-i:${ink(i)}"><strong>${inline(h)}</strong><span>${inline(t || "")}</span></li>`,
          )
          .join("")}</ol>`,
        b.caption,
      ),

    layers: (b) =>
      fig(
        "layers",
        b.title,
        `<ol class="layers">${b.items
          .map(
            ([n, t, tag], i) =>
              `<li style="--ink-i:${ink(i)}"><span class="layers__name">${inline(n)}</span><span class="layers__desc">${inline(t)}</span>${tag ? `<span class="layers__tag">${esc(tag)}</span>` : ""}</li>`,
          )
          .join("")}</ol>`,
        b.caption,
      ),

    timeline: (b) =>
      fig(
        "timeline",
        b.title,
        `<ol class="timeline">${b.items
          .map(
            ([y, t]) =>
              `<li><time>${esc(y)}</time><span>${inline(t)}</span></li>`,
          )
          .join("")}</ol>`,
        b.caption,
      ),

    stats: (b) =>
      fig(
        "stats",
        b.title,
        `<dl class="stats">${b.items
          .map(
            ([big, small], i) =>
              `<div style="--ink-i:${ink(i)}"><dt>${inline(big)}</dt><dd>${inline(small)}</dd></div>`,
          )
          .join("")}</dl>`,
        b.caption,
      ),

    bars: (b) => {
      const max = Math.max(...b.data.map((d) => d[1])) || 1;
      const u = b.unit ? ` ${esc(b.unit)}` : "";
      return fig(
        "bars",
        b.title,
        `<ul class="bars">${b.data
          .map(
            ([l, v], i) =>
              `<li><span class="bars__label">${inline(l)}</span><span class="bars__track"><span class="bars__fill" style="width:${((v / max) * 100).toFixed(1)}%;background:${ink(i)}"></span></span><span class="bars__val">${v}${u}</span></li>`,
          )
          .join("")}</ul>`,
        b.caption,
      );
    },

    donut: (b) => {
      const total = b.data.reduce((a, d) => a + d[1], 0) || 1;
      const r = 60,
        C = 2 * Math.PI * r;
      let acc = 0;
      const arcs = b.data
        .map(([, v], i) => {
          const len = (v / total) * C;
          const s = `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${ink(i)}" stroke-width="30" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 90 90)" style="mix-blend-mode:var(--blend)"/>`;
          acc += len;
          return s;
        })
        .join("");
      const u = b.unit ? esc(b.unit) : "";
      return fig(
        "donut",
        b.title,
        `<div class="donut"><svg viewBox="0 0 180 180" role="img" aria-label="${esc(b.title || "Donut chart")}">${arcs}</svg>` +
          `<ul class="legend">${b.data.map(([l, v], i) => `<li><i style="background:${ink(i)}"></i>${inline(l)} <b>${v}${u}</b></li>`).join("")}</ul></div>`,
        b.caption,
      );
    },

    line: (b) => {
      const W = 520,
        H = 220,
        L = 36,
        Rr = 16,
        T = 16,
        B = 30;
      const n = b.labels.length;
      const all = b.series.flatMap((s) => s.values);
      const max = Math.ceil(Math.max(...all) / 5) * 5 || 5;
      const x = (i) => L + (n === 1 ? 0 : (i * (W - L - Rr)) / (n - 1));
      const y = (v) => T + (1 - v / max) * (H - T - B);
      const grid = [0, 0.25, 0.5, 0.75, 1]
        .map((f) => {
          const v = Math.round(max * f);
          return `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule-soft)" stroke-width="1"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
        })
        .join("");
      const xl = b.labels
        .map(
          (l, i) =>
            `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`,
        )
        .join("");
      const lines = b.series
        .map(
          (s, si) =>
            `<polyline fill="none" stroke="${ink(si ? si + 1 : 0)}" stroke-width="3" stroke-linejoin="round" points="${s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/>` +
            s.values
              .map(
                (v, i) =>
                  `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${ink(si ? si + 1 : 0)}"/>`,
              )
              .join(""),
        )
        .join("");
      const legend =
        b.series.length > 1
          ? `<ul class="legend">${b.series.map((s, i) => `<li><i style="background:${ink(i ? i + 1 : 0)}"></i>${esc(s.name)}</li>`).join("")}</ul>`
          : "";
      return fig(
        "line",
        b.title,
        scroll(
          `<svg viewBox="0 0 ${W} ${H}" style="max-width:${Math.round(W * 1.25)}px" role="img" aria-label="${esc(b.title || "Line chart")}">${grid}${xl}${lines}</svg>`,
          b.title || "Line chart",
        ) + legend,
        b.caption,
      );
    },

    sequence: (b) => {
      const id = ++uid,
        n = b.actors.length,
        cw = Math.max(132, Math.round(560 / n)),
        W = n * cw,
        rowH = 40,
        top = 64,
        H = top + b.msgs.length * rowH + 12;
      const ax = (i) => cw / 2 + i * cw;
      const head = b.actors
        .map(
          (a, i) =>
            `<rect x="${ax(i) - 56}" y="4" width="112" height="30" fill="var(--ink)"/><text x="${ax(i)}" y="24" text-anchor="middle" fill="var(--card)" font-weight="700">${esc(a)}</text>` +
            `<line x1="${ax(i)}" x2="${ax(i)}" y1="34" y2="${H}" stroke="var(--rule-soft)" stroke-dasharray="3 4"/>`,
        )
        .join("");
      const msgs = b.msgs
        .map(([f, t, text, dashed], i) => {
          const y = top + i * rowH,
            x1 = ax(f),
            x2 = ax(t),
            dir = x2 >= x1 ? -8 : 8;
          return (
            `<line x1="${x1}" x2="${x2 + dir}" y1="${y}" y2="${y}" stroke="var(--ink)" stroke-width="1.75"${dashed ? ' stroke-dasharray="6 4"' : ""} marker-end="url(#ah${id})"/>` +
            `<text x="${(x1 + x2) / 2}" y="${y - 7}" text-anchor="middle">${esc(text)}</text>`
          );
        })
        .join("");
      return fig(
        "sequence",
        b.title,
        scroll(
          `<svg viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W, 480)}px;max-width:${Math.round(W * 1.25)}px" role="img" aria-label="${esc(b.title || "Sequence diagram")}">` +
            `<defs><marker id="ah${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>${head}${msgs}</svg>`,
          b.title || "Sequence diagram",
        ),
        b.caption,
      );
    },

    gitgraph: (b) => {
      const step = 96,
        left = 70,
        rowH = 44,
        n = b.commits.length,
        lanes = b.lanes.length;
      const W = left + n * step,
        laneBottom = 30 + (lanes - 1) * rowH,
        H = laneBottom + 62;
      const pos = {};
      b.commits.forEach(
        (c, i) =>
          (pos[c.id] = { x: left + i * step, y: 30 + c.lane * rowH, c }),
      );
      const lab = b.lanes
        .map(
          (l, i) =>
            `<text x="0" y="${30 + i * rowH + 4}" font-weight="700">${esc(l)}</text>`,
        )
        .join("");
      const edges = b.commits
        .flatMap((c) =>
          (c.from || []).map((f) => {
            const a = pos[f],
              z = pos[c.id];
            if (!a) return "";
            const col = ink(z.c.lane);
            return a.y === z.y
              ? `<line x1="${a.x}" y1="${a.y}" x2="${z.x}" y2="${z.y}" stroke="${col}" stroke-width="4"/>`
              : `<path d="M${a.x} ${a.y} C${a.x + step / 2} ${a.y} ${z.x - step / 2} ${z.y} ${z.x} ${z.y}" fill="none" stroke="${col}" stroke-width="4"/>`;
          }),
        )
        .join("");
      const dots = b.commits
        .map((c) => {
          const p = pos[c.id];
          return (
            `<circle cx="${p.x}" cy="${p.y}" r="9" fill="var(--card)" stroke="${ink(c.lane)}" stroke-width="4"/>` +
            `<text x="${p.x}" y="${laneBottom + 30}" text-anchor="middle">${wrap(
              c.msg,
            )
              .map(
                (s, i) =>
                  `<tspan x="${p.x}" dy="${i ? 14 : 0}">${esc(s)}</tspan>`,
              )
              .join("")}</text>`
          );
        })
        .join("");
      return fig(
        "gitgraph",
        b.title,
        scroll(
          `<svg viewBox="-4 0 ${W + 12} ${H}" style="min-width:${Math.min(W, 480)}px;max-width:${Math.round(W * 1.25)}px" role="img" aria-label="${esc(b.title || "Commit history")}">${lab}${edges}${dots}</svg>`,
          b.title || "Commit history",
        ),
        b.caption,
      );
    },

    er: (b) =>
      fig(
        "er",
        b.title,
        scroll(
          `<div class="er">${b.tables
            .map(
              (t, i) =>
                `<table class="er__table" style="--ink-i:${ink(i)}"><caption>${esc(t.name)}</caption><tbody>${t.cols.map((c) => `<tr><td>${esc(c)}</td></tr>`).join("")}</tbody></table>` +
                (i < b.tables.length - 1
                  ? `<span class="er__link" aria-hidden="true">${esc((b.links || [])[i] || "")}</span>`
                  : ""),
            )
            .join("")}</div>`,
          b.title || "Database tables",
        ),
        b.caption,
      ),
  };

  P.blocks = {
    render: (b) => (R[b.type] ? R[b.type](b) : ""),
    renderAll: (list) => (list || []).map((b) => P.blocks.render(b)).join(""),
    types: Object.keys(R),
  };
})();
