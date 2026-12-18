# Kairos site

The Kairos website: the case study, a quick start guide (SDK and MCP setup), the API reference and the team. React + Vite, in an editorial style: Instrument Serif for section names, Geist Mono for other titles, labels and code, Geist for text (both from Google Fonts, as on the write-up site), Unbounded Black for the KAIROS masthead, IBM Plex Mono for the top bar, and thin rules. The case study shows one section per page, with a breadcrumb and previous/next links (`src/styles/site.css`).

The site is published to GitHub Pages at https://kairos-memory.github.io/kairos-site/ by `.github/workflows/pages.yml`, on every push to `write-up-UI-v3`.

- Pages and their sections live in `src/content/pages.ts`. Each section's text is a Markdown file in `src/content/case-study/`, `src/content/guides/`, `src/content/walkthrough/`, `src/content/api/`, `src/content/sdk/` or `src/content/mcp/`, in the small subset `src/components/Markdown.tsx` describes (headings, lists, code and diagrams in ``` fences, `<visual: …>` lines for figures). The Quick Start and API text follows the Kairos READMEs. The team (names and emails) is `TEAM` in `pages.ts`.
- Each `<visual: …>` line is drawn as an animated diagram that replays on hover, focus or tap: `src/visuals/Visual.tsx` picks the scene by a phrase in the line, and `src/visuals/scenes.tsx` draws it (styles in `src/styles/visuals.css`). `tests/visuals.test.ts` checks that every visual line has exactly one scene.
- Pages are addressed by hash: `#/case-study`, `#/guides`, `#/walkthrough`, `#/api`, `#/team`, plus `/<section-id>` to jump to a section. `#/` (or any unknown address) is the landing page, which fits on one screen.
- Light/dark switch in the top bar (light by default, remembered in localStorage).

`node_modules` is currently a link to `../../Kairos/dashboard/node_modules` (same package versions). To give this site its own copy, delete the link and run `npm install`.

```
npm run dev      # http://localhost:5180
npm run build
npm test
```
