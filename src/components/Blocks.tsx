import { useState } from 'react'

import type { Block } from '../content/pages'
import { KText } from './KText'

/** Grey lines standing in for prose that has not been written yet. */
function Placeholder({ lines }: { lines: number }) {
  return (
    <div className="placeholder" aria-label="Text to come">
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="placeholder-line" style={{ width: i === lines - 1 ? '58%' : `${92 - ((i * 7) % 14)}%` }} />
      ))}
    </div>
  )
}

function Text({ lines, body }: { lines: number; body?: string }) {
  return body ? (
    <p className="prose">
      <KText text={body} />
    </p>
  ) : (
    <Placeholder lines={lines} />
  )
}

/** A code sample; mono-spaced placeholder lines until it has a body. */
function Code({ lines, body }: { lines: number; body?: string }) {
  return (
    <pre className="frame code" aria-label={body ? undefined : 'Code to come'}>
      {body ? (
        <code>{body}</code>
      ) : (
        Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            className="placeholder-line"
            style={{ width: `${30 + ((i * 23) % 55)}%`, marginLeft: i % 3 === 1 ? '6%' : 0 }}
          />
        ))
      )}
    </pre>
  )
}

/** Icons for a team member's contact links, drawn as simple outlines. */
const CONTACT_ICONS: { label: string; path: string }[] = [
  { label: 'Email', path: 'M4 6h16v12H4z M4 6l8 7 8-7' },
  { label: 'Website', path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18' },
  { label: 'LinkedIn', path: 'M5 9v10 M5 5v.5 M10 19v-10 M10 13c0-3 6-4 6 0v6' },
]

/**
 * Team member cards, after the Beekeeper team page: a round photo, name, location and contact links.
 * Photo, name, location and link addresses are still to come.
 */
function Team({ members }: { members: number }) {
  return (
    <ul className="team">
      {Array.from({ length: members }, (_, i) => (
        <li key={i} className="team-card" aria-label="Team member to come">
          <span className="team-photo" />
          <span className="placeholder-line team-name" />
          <span className="placeholder-line team-place" />
          <span className="team-links">
            {CONTACT_ICONS.map((icon) => (
              <span key={icon.label} className="team-link" title={`${icon.label} to come`}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d={icon.path} />
                </svg>
              </span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  )
}

function List({ items }: { items: number }) {
  return (
    <ul className="bullets" aria-label="List to come">
      {Array.from({ length: items }, (_, i) => (
        <li key={i}>
          <span className="placeholder-line" style={{ width: `${48 + ((i * 17) % 40)}%` }} />
        </li>
      ))}
    </ul>
  )
}

function Figure({ label }: { label?: string }) {
  return (
    <figure className="frame figure">
      <div className="frame-art" />
      <figcaption>{label ?? <span className="placeholder-line figure-caption-bar" aria-label="Caption to come" />}</figcaption>
    </figure>
  )
}

/** One evolving visual the reader tabs through instead of scrolling. Slides are empty for now. */
function Slideshow({ label, slides }: { label: string; slides: number }) {
  const [index, setIndex] = useState(0)
  const go = (i: number) => setIndex(Math.max(0, Math.min(slides - 1, i)))
  return (
    <section
      className="frame slideshow"
      aria-roledescription="slideshow"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1)
        if (e.key === 'ArrowLeft') go(index - 1)
      }}
    >
      <div className="frame-art slideshow-stage">
        <span className="slideshow-count">
          {index + 1} / {slides}
        </span>
      </div>
      <div className="slideshow-bar">
        <span className="slideshow-label">{label}</span>
        <div className="slideshow-dots">
          {Array.from({ length: slides }, (_, i) => (
            <button
              key={i}
              type="button"
              className={i === index ? 'dot is-active' : 'dot'}
              aria-label={`Slide ${i + 1}`}
              aria-current={i === index}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <div className="slideshow-arrows">
          <button
            type="button"
            className="arrow"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Previous slide"
          >
            ←
          </button>
          <button
            type="button"
            className="arrow"
            onClick={() => go(index + 1)}
            disabled={index === slides - 1}
            aria-label="Next slide"
          >
            →
          </button>
        </div>
      </div>
    </section>
  )
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'text':
      return <Text lines={block.lines} body={block.body} />
    case 'figure':
      return <Figure label={block.label} />
    case 'slideshow':
      return <Slideshow label={block.label} slides={block.slides} />
    case 'code':
      return <Code lines={block.lines} body={block.body} />
    case 'team':
      return <Team members={block.members} />
    case 'list':
      return <List items={block.items} />
  }
}
