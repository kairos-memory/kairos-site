/**
 * A title with the Kairos duck (the logo kit's full mascot) hiding behind its letters, always showing
 * through the gaps between them. On a section title, once the title is fully on screen the duck slides
 * (over 2 seconds, duck.css) until its head peeks out, and slips back once the title leaves the screen.
 * A page's main title (`still`) is different: its duck is always peeking and never moves.
 *
 * Where it hides is the title's `spot`:
 *  - 'start': behind the first letter, sliding left to peek out past it;
 *  - 'end': behind the last letter, sliding right to peek out past it;
 *  - a number from 0 to 1: rising over the top of the letter that far along the title.
 * Each section title on a page gets its own spot (sectionSpots), so no two ducks peek from the same place.
 */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'

import duckMascot from '../assets/duck-mascot.png'
import { KText } from '../components/KText'

export type PeekSpot = 'start' | 'end' | number

/** Points along a title for ducks rising over a letter, far enough apart to land on different letters. */
const TOP_SPOTS = [0.5, 0.2, 0.8, 0.35, 0.65, 0.1, 0.9, 0.05, 0.95, 0.27, 0.43, 0.57, 0.73]

/** A small seeded random generator (mulberry32), so a page's ducks are mixed but stay put between visits. */
function seededRandom(seed: string): () => number {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * One spot per section title on a page, all different. With two or more titles, at least one duck peeks
 * from the first letter and one from the last; the rest rise over letters. The order is shuffled with
 * the page's id as the seed, so each page has its own mix and no pattern repeats across pages.
 */
export function sectionSpots(pageId: string, count: number): PeekSpot[] {
  const random = seededRandom(pageId)
  const sides: PeekSpot[] = count >= 2 ? ['start', 'end'] : [random() < 0.5 ? 'start' : 'end']
  const shuffled = shuffle(TOP_SPOTS, random)
  const tops = Array.from({ length: Math.max(0, count - sides.length) }, (_, i) => shuffled[i % shuffled.length])
  return shuffle([...sides, ...tops], random)
}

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

export function PeekTitle({ text, spot, still = false }: { text: string; spot: PeekSpot; still?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const onScreen = useOnScreen(ref)
  const peeking = still || onScreen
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
    <span className={`title-peek title-peek-${spot === 'start' ? 'left' : 'right'}${still ? ' is-still' : ''}${state}`} aria-hidden>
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
