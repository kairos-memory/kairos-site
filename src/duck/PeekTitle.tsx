/**
 * A title with the Kairos duck (the logo kit's full mascot) hiding behind its letters, always showing
 * through the gaps between them. On a section title, once the title is fully on screen the duck slides
 * (over 2 seconds, duck.css) until its head peeks out, and slips back once the title leaves the screen.
 * A page's main title (`still`) is different: its duck is always peeking and never moves.
 *
 * Where it hides is the title's `spot`:
 *  - 'start': behind the first letter, sliding left to peek out past it;
 *  - 'end': behind the last letter, sliding right to peek out past it;
 *  - { rightOf: word }: behind that word's last letter, sliding right to peek out past it.
 * Which spot each section title gets is decided in peekSpots.ts.
 */
import { useEffect, useRef, useState, type RefObject } from 'react'

import duckMascot from '../assets/duck-mascot.png'
import { KText } from '../components/KText'
import { rightOfIndex, type PeekSpot } from './peekSpots'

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
  const state = peeking ? ' is-peeking' : ''
  const head = <img src={duckMascot} alt="" draggable={false} />
  const duck = (
    <span
      className={`title-peek title-peek-${spot === 'start' ? 'left' : 'right'}${still ? ' is-still' : ''}${state}`}
      aria-hidden
    >
      <span className="title-peek-clip">{head}</span>
    </span>
  )
  if (typeof spot === 'object') {
    // Behind the end of a word inside the title, peeking out to its right.
    const at = rightOfIndex(text, spot.rightOf)
    return (
      <span ref={ref} className="peek-title">
        <KText text={text.slice(0, at + 1)} />
        {duck}
        <KText text={text.slice(at + 1)} />
      </span>
    )
  }
  return (
    <span ref={ref} className="peek-title">
      {spot === 'start' && duck}
      <KText text={text} />
      {spot === 'end' && duck}
    </span>
  )
}
