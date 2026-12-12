import { useEffect, useState } from 'react'

import type { Definition } from '../content/pages'
import { Inline } from './Markdown'
import '../styles/reference.css'

/**
 * A page's terms, for the reader to glance at while reading: a sticky rail beside the text on wide screens, and a
 * Definitions button that opens them as a sheet on narrower ones. Definitions use the Markdown inline subset.
 */
export function Glossary({ entries }: { entries: Definition[] }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <aside className="glossary-col" aria-label="Definitions">
      <button
        type="button"
        className="glossary-toggle"
        aria-expanded={open}
        aria-controls="glossary"
        onClick={() => setOpen((o) => !o)}
      >
        Definitions
      </button>
      <div className="glossary-sticky">
        <div id="glossary" className={open ? 'glossary is-open' : 'glossary'}>
          <div className="glossary-head">
            <p>Definitions</p>
            <button type="button" className="glossary-close" onClick={() => setOpen(false)} aria-label="Close definitions">
              ✕
            </button>
          </div>
          <dl>
            {entries.map((entry) => (
              <div key={entry.term} className="glossary-entry">
                <dt>{entry.term}</dt>
                <dd>
                  <Inline text={entry.definition} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </aside>
  )
}
