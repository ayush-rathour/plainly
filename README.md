# Plainly

Plain-English notes on how the web works. A static site: plain HTML, CSS and JavaScript, no build step, no installs. **The folder is the website.**

Fonts: Bricolage Grotesque (headings), Geist (text and UI) and Geist Mono (code), self-hosted in `fonts/` and declared at the top of `css/tokens.css`. Code blocks have an icon-only copy button.

Design concept: two-ink print. Flat shapes in blue, orange and teal overprint with `mix-blend-mode: multiply`, so overlaps darken like real ink. Square corners, hairline rules, Bricolage Grotesque and Geist.

## Run it

Notes load from `posts.json` with `fetch`, so open the folder through a server, not by double-clicking:

```bash
python3 -m http.server
# then open http://localhost:8000
```

## Structure

```
Plainly/
├── index.html        home: curated grid with topic filters
├── notes.html        archive grouped by month, with filters and sort
├── note.html         one template for every note (note.html?slug=...)
├── search.html       search notes and glossary terms
├── random.html       shuffle to a random note, with a quick check
├── glossary.html     the glossary: every term in the notes
├── legal.html        terms, disclaimer, privacy, copyright and credits (static text)
├── 404.html          page not found
├── posts.json        every note (the only file you edit to publish)
├── favicon.svg / favicon.ico / apple-touch-icon.png
├── fonts/              bricolage.woff2, geist.woff2, geist-mono.woff2
├── css/
│   ├── tokens.css      fonts, colors, type, space, layout
│   ├── base.css        reset, type, header, buttons, chips
│   ├── components.css  cards, archive, search, random, terms, note, reading aids, footer, 404
│   └── blocks.css      diagrams, tables, code, callouts
└── js/
    ├── data.js         loads posts.json, helpers, "today" and scheduling
    ├── art.js          the two-ink illustration for each theme
    ├── blocks.js       turns a section's blocks into HTML and SVG
    ├── search.js       word-level search with light stemming
    ├── random.js       shuffle logic
    └── app.js          header, footer, and one controller per page
```

Every HTML page is a thin shell: `<body data-page="home|notes|note|search|random|glossary|legal|404">`. `app.js` builds the header, the footer and the page body (except `legal`, whose text is written in the HTML).

## Publish a note

Add an object to `posts.json`, save, upload. A note only appears once its `published` date is today or earlier, so you can queue notes ahead of time.

```json
{
  "slug": "how-dns-works",
  "title": "How DNS Works: The Internet's Phone Book",
  "description": "One or two sentences. Used for the meta description.",
  "category": "Technology",
  "kicker": "Technology explained",
  "published": "2026-12-19",
  "theme": "internet",
  "difficulty": "Beginner",
  "intro": "One short paragraph that opens the note.",
  "sections": [
    {
      "heading": "First, what is DNS?",
      "body": "Plain paragraphs. Separate them with a blank line.\n\nInline text supports **bold** and `code`.",
      "blocks": []
    }
  ],
  "takeaway": "The one thing to remember.",
  "terms": [{ "term": "DNS", "meaning": "Domain Name System: ..." }],
  "quick_check": [{ "question": "What does DNS do?", "answer": "..." }]
}
```

- `category`: `Development`, `Technology`, `Design`, `Security` or `AI`
- `difficulty`: `Beginner` (concepts and everyday analogies, nothing needed first), `Intermediate` (assumes you know what a browser, server and URL are; you read some code, config or commands) or `Advanced` (internals and trade-offs; assumes you have used the tool or idea)
- `theme` picks the illustration: `internet`, `api`, `database`, `ai`, `os`, `cloud`, `git`, `deploy`, `security`, `speed`, `code`, `design`
- Every theme has several artworks (see `THEMES` in `js/art.js`). Notes in the same theme get them in order. Add `"art": 2` to a note to choose one (0 is the first). To add an artwork, append a function to that theme's list.
- Reading time is worked out from the text. Add `"minutes": 6` to override it.
- The archive shows a shorter title (the part before the first colon). Add the slug to `SHORT` in `js/data.js` to set your own.
- To feature a note on the home grid, add its slug to `HOME_ORDER` in `js/data.js`.

### Blocks

A section can have a `blocks` array. Diagrams and charts are drawn from data, so no image files are needed. Any block can also take `title` and `caption`.

| `type`      | Fields                                                                       |
| ----------- | ---------------------------------------------------------------------------- |
| `p`         | `t`                                                                          |
| `callout`   | `t`, `title`, `kind` (`note`, `tip`, `warn`)                                 |
| `code`      | `code`, `lang`, `file`, `caption`                                            |
| `table`     | `head`, `rows`                                                               |
| `checklist` | `items`                                                                      |
| `compare`   | `left`, `right`: `{ title, items }`                                          |
| `flow`      | `steps`: `[["Title", "sub"], ...]`, `vertical`                               |
| `layers`    | `items`: `[["Title", "text", "TAG"], ...]`                                   |
| `timeline`  | `items`: `[["label", "text"], ...]`                                          |
| `stats`     | `items`: `[["85%", "label"], ...]`                                           |
| `bars`      | `data`: `[["label", 40], ...]`, `unit`, `max`                                |
| `donut`     | `data`: `[["label", 30], ...]`, `unit`                                       |
| `line`      | `labels`, `series`: `[{ name, values }]`                                     |
| `sequence`  | `actors`, `msgs`: `[[from, to, "text", dashed?], ...]` (from/to are indexes) |
| `gitgraph`  | `lanes`, `commits`: `[{ id, lane, msg, from: [ids] }]`                       |
| `er`        | `tables`: `[{ name, cols }]`, `links`                                        |

## Reading aids

- **Glossary popovers.** In a note's section text, the first mention of each of the note's own `terms` is underlined with dots. Hover it (mouse), tap it (touch) or focus it and press Enter (keyboard) to see the meaning in a small popover. Tap again, tap elsewhere, scroll or press Esc to close it. Acronyms (DNS, CDN) match exactly; other terms match any capitalisation and a plural. Text inside code is skipped, and terms that never appear in the body are simply not marked. Every term is still listed in the glossary.
- **Reading progress bar.** A thin blue bar at the top of a note fills as you read.
- **Contents list.** On desktop the list stays beside the note and marks the section you are in. On tablets and phones it becomes a sticky bar showing the current section, and tapping it opens the list.
- **Press `/`** on any page to open search. On the search page it focuses the box. It does nothing while you are typing in a field.

## Preview scheduled notes

Add `?asof=YYYY-MM-DD` to any page to see the site as of that date, for example `index.html?asof=2027-01-15`.

## Meta tags

Each page has a title, description, favicon, theme color, Open Graph and Twitter tags in its `<head>`. On `note.html`, `app.js` replaces the title, description, `og:` and `twitter:` tags and the canonical URL with the note's own once it loads. Search engines that run JavaScript read these. Social link previews generally do not run JavaScript, so they show the generic note tags.

## Deploy

Upload the folder to any static host (GitHub Pages, Netlify, Cloudflare Pages, your own server). `404.html` uses `<base href="/" />` so its CSS and links still load from any broken URL. That assumes the site lives at the root of its domain. If you host it in a subfolder (for example `username.github.io/Plainly/`), change that line to the subfolder path (`<base href="/Plainly/" />`).

## Credit

Built by Ayush Rathour: [ayushrathour.site](https://ayushrathour.site)
