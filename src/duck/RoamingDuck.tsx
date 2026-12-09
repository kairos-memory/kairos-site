/**
 * The duck that travels with the reader. It lives in page coordinates: it lands exactly where the
 * reader clicks and stays there as the page scrolls. The screen edges push it: once a scroll takes
 * any of it past the top or bottom edge, it walks back until it is fully inside that edge, and no
 * further. So scrolling down keeps it at the top of the screen, and scrolling up faster than it walks
 * leaves it at the bottom once it catches up. It walks at 200px/s while any of it is on screen, and
 * runs at 800px/s while it is entirely off screen, faster if needed so it is never off screen for more
 * than 5 seconds (speeds in duckMotion.ts).
 *
 * Layering: while walking or resting after a walk it sits behind the page content (text, figures,
 * slideshows); a jump or flight puts it on top, and it stays on top where it lands until it walks again.
 * Movement rules live in duckMotion.ts; this component drives them per animation frame.
 */
import { useEffect, useRef, useState } from 'react'

import duckFigure from '../assets/duck-figure.svg'
import { DuckFeet } from './DuckFeet'
import { catchUpSpeed, click, createMotion, step, WALK_SPEED, walkToward, type Motion } from './duckMotion'

/** What the duck is doing; duck.css animates the standing duck for each. */
type DuckPose = 'stand' | 'walk' | 'jump' | 'fly'

const EDGE_GAP = 12
/** Keep the walking pose this long after the last step, so steady scrolling reads as one walk. */
const WALK_LINGER_MS = 220

function topbarHeight(): number {
  return document.querySelector('.topbar')?.getBoundingClientRect().height ?? 0
}

export function RoamingDuck() {
  const el = useRef<HTMLDivElement>(null)
  const motion = useRef<Motion | null>(null)
  const [pose, setPose] = useState<DuckPose>('stand')
  const [front, setFront] = useState(false)
  const poseRef = useRef<DuckPose>('stand')
  const frontRef = useRef(false)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duckHeight = () => el.current?.offsetHeight ?? 76
    const duckWidth = () => el.current?.offsetWidth ?? 70

    /** The visible part of the page, below the sticky top bar. */
    const view = () => ({ top: window.scrollY + topbarHeight(), bottom: window.scrollY + window.innerHeight })

    const clampToPage = (p: { x: number; y: number }) => {
      const half = Math.min(duckWidth() / 2, window.innerWidth / 2)
      const pageHeight = document.documentElement.scrollHeight
      return {
        x: Math.min(window.innerWidth - half, Math.max(half, p.x)),
        y: Math.min(pageHeight, Math.max(duckHeight(), p.y)),
      }
    }

    motion.current = createMotion(
      clampToPage({ x: window.innerWidth - duckWidth() / 2 - 16, y: window.scrollY + window.innerHeight - EDGE_GAP }),
    )
    /** Set by scrolling; cleared by a click or once the duck is back in view. */
    let followScroll = false
    let walkTarget: number | null = null
    let lastStep = -Infinity
    /** Whether the current walk is a run (the duck is entirely off screen). */
    let running = false
    /** When the duck went entirely off screen, or null while any of it is on screen. */
    let offscreenSince: number | null = null
    let lastTime = performance.now()
    let frame = 0

    const setLayer = (onTop: boolean) => {
      if (onTop !== frontRef.current) {
        frontRef.current = onTop
        setFront(onTop)
      }
    }

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || !motion.current) return
      // The click that switches the duck on (or off) is not a request to move.
      if (e.target instanceof Element && e.target.closest('[data-duck-toggle]')) return
      // Selecting text is not a request to move.
      const sel = window.getSelection()
      if (sel && !sel.isCollapsed) return
      const target = clampToPage({ x: e.clientX + window.scrollX, y: e.clientY + window.scrollY })
      followScroll = false
      walkTarget = null
      setLayer(true)
      motion.current = reduced ? createMotion(target) : click(motion.current, target, window.innerWidth)
    }

    const onScroll = () => {
      followScroll = true
    }

    /** Where the duck should walk to so it is fully in view, or null if it already is. */
    const reentryTarget = (m: Motion): number | null => {
      const v = view()
      const h = duckHeight()
      if (m.pos.y - h >= v.top && m.pos.y <= v.bottom) return null
      // The edge it crosses decides where it walks: past the top edge → just inside the top.
      const pastTop = m.pos.y - h < v.top
      return pastTop ? Math.min(v.bottom - EDGE_GAP, v.top + h + EDGE_GAP) : v.bottom - EDGE_GAP
    }

    const tick = (now: number) => {
      // Cap long frames (a background tab) but not ordinary slow ones, so walking speed holds at low frame rates.
      const dt = Math.min(0.12, (now - lastTime) / 1000)
      lastTime = now
      let m = step(motion.current!, dt, window.innerWidth)

      if (m.mode === 'idle' && followScroll) {
        const target = reentryTarget(m)
        if (target !== null) {
          walkTarget = target
          setLayer(false)
        }
        followScroll = walkTarget !== null
      }
      if (walkTarget !== null && m.mode === 'idle') {
        const v = view()
        const h = duckHeight()
        const onScreen = m.pos.y > v.top && m.pos.y - h < v.bottom
        running = !onScreen
        let speed = WALK_SPEED
        if (!onScreen) {
          offscreenSince ??= now
          const toEdge = m.pos.y <= v.top ? v.top - m.pos.y : m.pos.y - h - v.bottom
          speed = catchUpSpeed(toEdge, (now - offscreenSince) / 1000)
        }
        m = walkToward(m, walkTarget, dt, window.innerWidth, speed)
        lastStep = now
        if (Math.abs(m.pos.y - walkTarget) < 1) walkTarget = null
      }
      if (offscreenSince !== null) {
        const v = view()
        if (m.pos.y > v.top && m.pos.y - duckHeight() < v.bottom) offscreenSince = null
      }
      const walking = now - lastStep < WALK_LINGER_MS
      // A pause in the walk ends its zigzag; the next walk starts a fresh one from where it stands.
      if (!walking && m.zig) m = { ...m, zig: null }
      motion.current = m

      const next: DuckPose = m.mode === 'fly' ? 'fly' : m.mode === 'jump' ? 'jump' : walking ? 'walk' : 'stand'
      if (next !== poseRef.current) {
        poseRef.current = next
        setPose(next)
      }

      const node = el.current
      if (node) {
        node.style.transform = `translate3d(${m.pos.x - node.offsetWidth / 2}px, ${m.pos.y - m.lift - node.offsetHeight}px, 0)`
        node.style.setProperty('--facing', String(m.facing))
        node.classList.toggle('is-running', walking && running)
      }
      frame = requestAnimationFrame(tick)
    }

    const onResize = () => {
      if (motion.current?.mode === 'idle') motion.current = createMotion(clampToPage(motion.current.pos))
    }

    window.addEventListener('click', onClick)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('click', onClick)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div className={front ? 'duck-layer is-front' : 'duck-layer'} aria-hidden>
      <div ref={el} className={`roaming-duck is-${pose}`}>
        <div className="roaming-duck-flip">
          <div className="roaming-duck-body">
            <DuckFeet />
            <img src={duckFigure} alt="" className="roaming-duck-img" draggable={false} />
          </div>
        </div>
        <div className="roaming-duck-shadow" />
      </div>
    </div>
  )
}
