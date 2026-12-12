# Plainly

Tech, explained plainly. A standalone blog from the NOVIQ family: same palette
and typeface, its own site. Plain HTML, CSS and JavaScript. No build step, no
installs. **The folder is the website.**

```
Plainly/
├── index.html        <- home: hero, topic filters, search
├── post.html         <- one template that shows any note (post.html?slug=...)
├── about.html
├── 404.html
├── data/posts.json   <- every note (the only file you edit to publish)
└── assets/
    ├── config.js     <- name, tagline, author, link back to NOVIQ
    ├── app.js        <- header, footer, notes list, note page
    ├── covers.js     <- the 11 cover illustrations
    └── style.css, favicon.svg
```

## What's in the design

- **Dark-only**, editorial look: deep ink background, lime and violet accents, Sen for the interface, Source Serif 4 for reading, JetBrains Mono for code. There is no light theme or toggle.
- Home: big headline, live stats, topic marquee, featured latest note, topic filters with counts, search (press `/`), skeleton loading cards and scroll-reveal animations.
- Notes: reading-progress bar, sticky contents list, numbered sections with anchor links, copy-link button, copy-code buttons, older/newer navigation, related notes and a back-to-top button.
- Responsive from 320px phones to wide desktops; respects `prefers-reduced-motion`.

## Rich blocks inside a note

Each section can have a `blocks` array next to (or instead of) `body`. Diagrams and charts are drawn from data, so no image files are needed.

| `type`      | Fields                                                                             |
| ----------- | ---------------------------------------------------------------------------------- |
| `p`, `h3`   | `t`                                                                                |
| `list`      | `items`, `ordered`                                                                 |
| `callout`   | `t`, `title`, `kind` (`tip`, `note`, `warn`)                                       |
| `quote`     | `t`, `by`                                                                          |
| `code`      | `lang`, `code`, `file`, `caption` (js, html, css, sql, bash, py, json, http, yaml) |
| `table`     | `head`, `rows`, `title`, `caption`                                                 |
| `stats`     | `items`: `[["85%", "label"], ...]`                                                 |
| `compare`   | `left`, `right`: `{title, items}`                                                  |
| `timeline`  | `items`: `[["label", "text"], ...]`                                                |
| `checklist` | `items`                                                                            |
| `flow`      | `steps`: `[["Title", "sub"], ...]`, `title`, `vertical`                            |
| `layers`    | `items`: `[["Title", "text", "TAG"], ...]`                                         |
| `bars`      | `data`: `[["label", 40], ...]`, `unit`, `max`                                      |
| `donut`     | `data`: `[["label", 30], ...]`, `unit`                                             |
| `line`      | `labels`, `series`: `[{name, values}]`                                             |
| `sequence`  | `actors`, `msgs`: `[[from, to, "text", dashed?], ...]`                             |
| `gitgraph`  | `lanes`, `commits`: `[{id, lane, msg, from:[ids]}]`                                |
| `er`        | `tables`: `[{name, cols}]`, `links`                                                |
| `figure`    | `svg` (your own inline SVG)                                                        |

Any block also accepts `title` and `caption`. Inline text supports `` `code` ``, `**bold**` and `[label](https://url)`.

## Publish a new note

Add an object to `data/posts.json`, save, upload.

```json
{
  "slug": "what-is-dns",
  "title": "What Is DNS?",
  "description": "Shown on cards, in search results and link previews.",
  "category": "Technology",
  "published": "2026-12-14",
  "theme": "internet",
  "intro": "Opening paragraph.",
  "sections": [
    {
      "heading": "Section title",
      "body": "Paragraph.",
      "blocks": [{ "type": "callout", "t": "A tip.", "kind": "tip" }]
    }
  ],
  "terms": [{ "term": "Resolver", "meaning": "..." }],
  "quick_check": [{ "question": "...", "answer": "..." }],
  "takeaway": "The one-line summary."
}
```

- Required: `slug`, `title`, `description`, `category`, `published` (YYYY-MM-DD), `theme`, `intro`, `sections`, `takeaway`.
- `theme` picks the cover: internet, git, design, code, api, database, deploy, security, ai, cloud, speed. Unknown values fall back to `code`.
- A new `category` automatically gets its own filter, Topics entry and footer link.
- Note numbers and read times are worked out for you (visuals add reading time).

## Run locally

```
python3 -m http.server 8000
```

Open http://localhost:8000. (Notes load with `fetch`, so opening the HTML files
directly won't work.)

## Deploy (Cloudflare Pages)

Build command: none. Output directory: `/` (the root).
Then edit `assets/config.js` and set `storeUrl` to the real NOVIQ address (no trailing slash). The footer and note pages link to `/explore.html?cat=study`, `/free-resources.html` and `/contact.html` on that address.

## Moving the blog out of NOVIQ

1. Deploy Plainly and confirm the notes load.
2. In NOVIQ, delete `blog.html`, `blog-note.html`, `assets/js/blog.js`,
   `data/blog-notes.json` and the blog styles in `style.css`.
3. In NOVIQ's `main.js`, change the `["blog", "Blog"]` nav item to link to Plainly.
4. In NOVIQ's `chatbot.js`, point the blog answers at Plainly's address.
5. Add a `_redirects` file to NOVIQ so old links keep working:

```
/blog            https://YOUR-PLAINLY-URL/  301
/blog.html       https://YOUR-PLAINLY-URL/  301
/blog-note.html  https://YOUR-PLAINLY-URL/  301
```

## Notes

- The dates on the original 8 notes are placeholders (weekly, 19 Oct to
  7 Dec 2026) because the old data had none. Set the real ones in `posts.json`.
- Notes are drawn by JavaScript, like NOVIQ's blog. Search engines can read
  them, but pre-built pages would index faster. If search traffic becomes a
  priority, that is the one thing worth revisiting later.
- No PNG app icons or social preview image yet; only `assets/favicon.svg`.
