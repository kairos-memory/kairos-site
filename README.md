# Kairos site

The Kairos website: the case study, a quick start guide (SDK and MCP setup), the API reference and the team. React + Vite, styled with the Kairos dashboard's colour tokens (`src/styles/tokens.css`); logo, favicon and duck head come from the Kairos logo kit.

- Pages and their sections live in `src/content/pages.ts`. Text and code blocks show placeholder lines until they get a `body`.
- Pages are addressed by hash: `#/case-study`, `#/guides`, `#/api`, `#/team`, plus `/<section-id>` to jump to a section. `#/` (or any unknown address) is the home page: what Kairos is and a card for each page.
- Light/dark switch in the top bar (dark by default, remembered in localStorage); light mode uses `src/assets/kairos-logo-light.svg`.
- Titles: a duck peeks out from behind a letter two seconds after the title comes into view (`src/duck/PeekTitle.tsx`).
- The roaming duck (off by default, "Duck" switch in the top bar): `src/duck/RoamingDuck.tsx`, movement rules in `src/duck/duckMotion.ts` (unit tested in `tests/`), drawing in `src/duck/Duck.tsx`.

`node_modules` is currently a link to `../../Kairos/dashboard/node_modules` (same package versions). To give this site its own copy, delete the link and run `npm install`.

```
npm run dev      # http://localhost:5180
npm run build
npm test
```
