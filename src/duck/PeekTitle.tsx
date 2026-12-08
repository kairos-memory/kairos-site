/**
 * A title with the Kairos duck (the logo kit's full mascot) hiding behind its letters, always showing
 * through the gaps between them. On a section title, once the title is fully on screen the duck slides
 * (over 2 seconds, duck.css) until its head peeks out, and slips back once the title leaves the screen.
 * A page's main title ('start') is different: its duck is always peeking and never moves.
 *
 * Where it hides is the title's `spot`:
 *  - 'start': leaning out past the first letter's left edge;
 *  - 'end': leaning out past the last letter's right edge;
 *  - a number from 0 to 1: rising over the top of the letter that far along the title.
 * Each title on a page gets its own spot (SECTION_SPOTS), so no two ducks peek from the same place.
 */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'

import duckMascot from '../assets/duck-mascot.png'
import { KText } from '../components/KText'

export type PeekSpot = 'start' | 'end' | number

/**
 * Spots for a page's section titles, in order. The page title (the hero's K, or a page heading)
 * already uses 'start', so it is not here. The fractions are far enough apart to land on different
 * letters of each title.
 */
export const SECTION_SPOTS: PeekSpot[] = ['end', 0.5, 0.2, 0.8, 0.35, 0.65, 0.1, 0.9, 0.05, 0.95]

/** Narrow letters are too thin to hide behind; a duck rising over them would float. */
const HIDES_A_DUCK = /^[A-HK-Za-hkm-z0-9]$/

/** The letter `f` of the way along `text`, skipping spaces, punctuation and thin letters, and never the first or last letter. */
function letterAt(text: string, f: number): number {
  const lo = 1
  const hi = text.length - 2
  const want = Math.min(hi, Math.max(lo, Math.round(f * (text.length - 1))))
  for (let d = 0; d <= text.length; d++) {
    for (const i of [want + d, want - d]) {
      if (i >= lo && i <= hi && HIDES_A_DUCK.test(text[i])) return i
    }
  }
  return want
}

let canvas: HTMLCanvasElement | null = null

/** A glyph's height above the baseline and its width, in em, in the element's font. */
function measureGlyph(el: Element, ch: string): { ascent: number; width: number } {
  canvas ??= document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const cs = getComputedStyle(el)
  ctx.font = `${cs.fontWeight} 100px ${cs.fontFamily}`
  const m = ctx.measureText(ch)
  return { ascent: m.actualBoundingBoxAscent / 100, width: m.width / 100 }
}

function useOnScreen(ref: RefObject<HTMLElement | null>) {
  const [peeking, setPeeking] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setPeeking(entry.isIntersecting), { threshold: 1 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref])
  return peeking
}

export function PeekTitle({ text, spot }: { text: string; spot: PeekSpot }) {
  const ref = useRef<HTMLSpanElement>(null)
  const onScreen = useOnScreen(ref)
  const peeking = spot === 'start' || onScreen
  const index = typeof spot === 'number' ? letterAt(text, spot) : -1
  const [glyph, setGlyph] = useState<{ ascent: number; width: number } | null>(null)

  useEffect(() => {
    if (index < 0 || !ref.current) return
    let live = true
    document.fonts.ready.then(() => {
      if (live && ref.current) setGlyph(measureGlyph(ref.current, text[index]))
    })
    return () => {
      live = false
    }
  }, [index, text])

  const state = peeking ? ' is-peeking' : ''
  const head = <img src={duckMascot} alt="" draggable={false} />

  if (index >= 0) {
    // Rising over a letter: the anchor sits on the baseline just after the letter.
    const style = glyph ? ({ '--ascent': `${glyph.ascent}em`, '--half': `${glyph.width / 2}em` } as CSSProperties) : undefined
    return (
      <span ref={ref} className="peek-title">
        <KText text={text.slice(0, index + 1)} />
        <span className={`title-peek title-peek-top${glyph ? state : ''}`} style={style} aria-hidden>
          <span className="title-peek-clip">{head}</span>
        </span>
        <KText text={text.slice(index + 1)} />
      </span>
    )
  }

  const duck = (
    <span className={`title-peek title-peek-${spot === 'start' ? 'left' : 'right'}${state}`} aria-hidden>
      <span className="title-peek-clip">{head}</span>
    </span>
  )
  return (
    <span ref={ref} className="peek-title">
      {spot === 'start' && duck}
      <KText text={text} />
      {spot === 'end' && duck}
    </span>
  )
}
