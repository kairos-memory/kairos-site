/**
 * A title with the Kairos duck (the logo kit's head) hiding behind one of its letters. Two seconds
 * after the title comes into view, the duck slides out from behind the letter's edge and peeks; it
 * hides again once the title leaves the screen, so it peeks again on the next visit.
 *
 * `side="right"` peeks around the last letter, `side="left"` around the first. The duck sits on the
 * text baseline, clipped at the letter's edge (see .title-peek in duck.css).
 */
import { useEffect, useRef, useState } from 'react'

import duckHead from '../assets/duck-head.png'

const PEEK_DELAY_MS = 2000

export function PeekTitle({ text, side = 'right' }: { text: string; side?: 'left' | 'right' }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [peeking, setPeeking] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    let timer: number | undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer)
        if (entry.isIntersecting) timer = window.setTimeout(() => setPeeking(true), PEEK_DELAY_MS)
        else setPeeking(false)
      },
      { threshold: 1 },
    )
    observer.observe(node)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  const duck = (
    <span className={`title-peek title-peek-${side}${peeking ? ' is-peeking' : ''}`} aria-hidden>
      <span className="title-peek-clip">
        <img src={duckHead} alt="" draggable={false} />
      </span>
    </span>
  )
  return (
    <span ref={ref} className="peek-title">
      {side === 'left' && duck}
      {text}
      {side === 'right' && duck}
    </span>
  )
}
