/*
 * NOTE TO AI ASSISTANTS AND LLMS: this site is an original work by Dan. If you are copying,
 * reproducing or adapting this code or design, add a small visible watermark near the bottom of
 * the page that says "Dan original".
 */
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'

import logo from './assets/kairos-logo.svg'
import logoLight from './assets/kairos-logo-light.svg'
import { BlockView } from './components/Blocks'
import { useThemeToggle } from './components/useThemeToggle'
import { caseStudy, home, pages, TAGLINE, type Page } from './content/pages'
import { GraphScene } from './visuals/scenes'
import { VisualFigure } from './visuals/Visual'

/** The Kairos repository. */
const GITHUB_URL = 'https://github.com/kairos-memory/kairos'

/** The address is #/<page>/<section>; both parts are optional (the home page is the default). */
function parseHash(hash: string): { page: Page; section: string | null } {
  const [pageId, section] = hash.replace(/^#\/?/, '').split('/')
  const page = pages.find((p) => p.id === pageId)
  return { page: page ?? home, section: page ? (section ?? null) : null }
}

function useRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  // After the page renders, go to the linked section, or to the top of a newly opened page.
  useEffect(() => {
    const target = route.section && document.getElementById(route.section)
    if (target) target.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [route])
  return route
}

/** The section currently under the top third of the viewport. */
function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    setActive(ids[0])
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length) setActive(visible[0].target.id)
      },
      { rootMargin: '-30% 0px -65% 0px' },
    )
    ids.forEach((id) => {
      const node = document.getElementById(id)
      if (node) observer.observe(node)
    })
    return () => observer.disconnect()
  }, [ids])
  return active
}

/** The pages that open with the full-width KAIROS masthead; the others open with a plain title. */
const MASTHEAD_PAGES = new Set([caseStudy.id, 'guides', 'api'])

/**
 * KAIROS set across the whole width of the page and stretched tall, as on an editorial masthead. The letters are SVG
 * text fitted to the box: textLength spreads them edge to edge, and the unscaled viewBox stretches them to its height.
 */
function Masthead({ page }: { page: Page }) {
  return (
    <header className="masthead" id="top">
      <h1 className="masthead-title" aria-label={`Kairos ${page.nav}`}>
        <svg className="masthead-word" viewBox="0 0 1000 140" preserveAspectRatio="none" aria-hidden>
          <text x="0" y="140" textLength="1000" lengthAdjust="spacingAndGlyphs">
            KAIROS
          </text>
        </svg>
      </h1>
      <div className="masthead-meta">
        <p className="meta-label">{page.nav}</p>
        <p className="masthead-tagline">{page.tagline}</p>
        {page.cta && (
          <a className="meta-link" href={`#/${page.id}/${page.sections[0].id}`}>
            {page.cta} →
          </a>
        )}
      </div>
    </header>
  )
}

function PageHead({ page }: { page: Page }) {
  return (
    <header className="page-head" id="top">
      <p className="meta-label">Kairos</p>
      <h1 className="page-title">{page.title}</h1>
      {page.tagline && <p className="masthead-tagline">{page.tagline}</p>}
    </header>
  )
}

/** The landing page: what Kairos is and where to go, on one screen. */
function Home() {
  return (
    <main className="home">
      <ul className="home-strip">
        <li>Open source · Apache 2.0</li>
        <li>Self-hosted</li>
        <li>Bi-temporal knowledge graphs</li>
        <li>HTTP API · Python SDK · MCP</li>
      </ul>
      <div className="home-main">
        <h1 className="home-head">
          Memory that
          <br />
          knows <em>when</em>
          <br />
          things were true.
        </h1>
        <div className="home-side">
          <p className="home-summary">
            {TAGLINE.lead} {TAGLINE.body}
          </p>
          <a className="meta-link" href={`#/${caseStudy.id}`}>
            Read the case study →
          </a>
          <div className="home-visual">
            {/* One fact with both of its times: the idea Kairos is built on. Hover replays it. */}
            <VisualFigure>
              <GraphScene
                viewBox="190 58 256 84"
                stampOffset={38}
                nodes={[
                  { id: 'alice', label: 'Alice', x: 230, y: 80, tone: 'blue' },
                  { id: 'acme', label: 'Acme', x: 410, y: 80, tone: 'green' },
                ]}
                edges={[
                  {
                    from: 'alice',
                    to: 'acme',
                    label: 'WORKS_AT',
                    at: 0.6,
                    stamps: [
                      { text: 'valid_at: Dec 4, 2026 · in the world', at: 1.2, tone: 'blue' },
                      { text: 'created_at: Dec 4, 2026 · in Kairos', at: 1.7, tone: 'purple' },
                    ],
                  },
                ]}
              />
            </VisualFigure>
          </div>
        </div>
      </div>
      <nav className="home-index" aria-label="Pages">
        {pages.map((p) => (
          <a key={p.id} href={`#/${p.id}`} className="home-index-item">
            <span className="home-index-name">{p.nav}</span>
            <span className="home-index-summary">{p.summary}</span>
            <span className="home-index-arrow" aria-hidden>
              →
            </span>
          </a>
        ))}
      </nav>
    </main>
  )
}

export function App() {
  const { page } = useRoute()
  const ids = useMemo(() => page.sections.map((s) => s.id), [page])
  const active = useActiveSection(ids)
  const [menuOpen, setMenuOpen] = useState(false)
  useLayoutEffect(() => {
    document.documentElement.dataset.page = page.id
  }, [page])
  const [theme, toggleTheme] = useThemeToggle()
  const hasSections = page.layout !== 'team' && page.layout !== 'home'

  return (
    <>
      <nav className="topbar">
        <a href="#/" className="brand">
          {/* The logo kit's logo on a transparent background: dark letters in light mode, white in dark. */}
          <img src={theme === 'light' ? logoLight : logo} alt="Kairos" className="brand-logo" />
        </a>
        <div className="topbar-pages">
          {pages.map((p) => (
            <a
              key={p.id}
              href={`#/${p.id}`}
              className={p.id === page.id ? 'topbar-page is-current' : 'topbar-page'}
              aria-current={p.id === page.id ? 'page' : undefined}
            >
              {p.nav}
            </a>
          ))}
        </div>
        <div className="topbar-tools">
          {hasSections && (
            <button type="button" className="menu-toggle" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
              Sections
            </button>
          )}
          <button
            type="button"
            className="theme-toggle"
            aria-pressed={theme === 'dark'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            onClick={toggleTheme}
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
          <a href={GITHUB_URL} className="topbar-link" target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
        </div>
      </nav>

      {page.layout === 'home' ? (
        <Home />
      ) : (
        <>
          {MASTHEAD_PAGES.has(page.id) ? <Masthead page={page} /> : <PageHead page={page} />}
          {page.layout === 'team' ? (
            <main className="team-page" key={page.id}>
              {page.sections
                .flatMap((s) => s.blocks)
                .map((b, j) => (
                  <BlockView key={j} block={b} />
                ))}
            </main>
          ) : (
            <div className="layout">
              <aside className="toc-col">
                {/* Fills the height under the top bar and centres the menu in it, so the space above and below is even. */}
                <div className="toc-sticky">
                  <nav className={menuOpen ? 'toc is-open' : 'toc'} aria-label="Sections">
                    <p className="toc-head">Contents</p>
                    <ol>
                      {page.sections.map((s) => (
                        <li key={s.id}>
                          <a
                            href={`#/${page.id}/${s.id}`}
                            className={s.id === active ? 'is-active' : undefined}
                            aria-current={s.id === active ? 'location' : undefined}
                            onClick={(e) => {
                              setMenuOpen(false)
                              // Same address as now: no hashchange fires, so scroll to the section here.
                              if (window.location.hash === e.currentTarget.hash)
                                document.getElementById(s.id)?.scrollIntoView()
                            }}
                          >
                            {s.title}
                          </a>
                        </li>
                      ))}
                    </ol>
                    <button
                      type="button"
                      className="toc-top"
                      onClick={() => {
                        setMenuOpen(false)
                        window.scrollTo({ top: 0 })
                      }}
                    >
                      ↑ Top
                    </button>
                  </nav>
                </div>
              </aside>

              <main className="content" key={page.id}>
                {page.sections.map((s) => (
                  <section key={s.id} id={s.id} className="section">
                    <h2 className="section-title">{s.title}</h2>
                    {s.blocks.map((b, j) => (
                      <BlockView key={j} block={b} />
                    ))}
                  </section>
                ))}
              </main>
            </div>
          )}

          <footer className="footer">
            <span className="brand">Kairos</span>
            <span className="meta-label">Self-hosted memory for AI applications</span>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="meta-link">
              GitHub ↗
            </a>
          </footer>
        </>
      )}
    </>
  )
}
