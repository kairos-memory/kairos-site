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
          <span key={i} className="placeholder-line" style={{ width: `${30 + ((i * 23) % 55)}%`, marginLeft: i % 3 === 1 ? '6%' : 0 }} />
        ))
      )}
    </pre>
  )
}

/** Team member cards: photo, name, role and links still to come. */
function Team({ members }: { members: number }) {
  return (
    <ul className="team">
      {Array.from({ length: members }, (_, i) => (
        <li key={i} className="frame team-card" aria-label="Team member to come">
          <span className="team-photo" />
          <Placeholder lines={2} />
        </li>
      ))}
    </ul>
  )
}

function Figure({ label }: { label: string }) {
  return (
    <figure className="frame figure">
      <div className="frame-art" />
      <figcaption>{label}</figcaption>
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
          <button type="button" className="arrow" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous slide">
            ←
          </button>
          <button type="button" className="arrow" onClick={() => go(index + 1)} disabled={index === slides - 1} aria-label="Next slide">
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
  }
}
