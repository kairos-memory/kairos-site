/**
 * The duck that travels with the reader. It lives in page coordinates: it lands exactly where the
 * reader clicks and stays there as the page scrolls. The screen edges push it: once a scroll takes
 * any of it past the top or bottom edge, it walks back until it is fully inside that edge, and no
 * further. So scrolling down keeps it at the top of the screen, and scrolling up faster than it walks
 * leaves it at the bottom once it catches up. It walks at 200px/s while any of it is on screen, and
 * runs at 800px/s while it is entirely off screen, faster if needed so it is never off screen for more
 * than 5 seconds (speeds in duckMotion.ts).
 *
 * Ducklings follow it in a line, each a little behind the one before. Now and then one waddles over a letter or a
 * figure and gets stuck there, wobbling, until it frees itself and hurries after the others (flying when they are
 * more than half the screen away).
 *
 * The layer sits over the page content and lets every click through. Movement rules live in duckMotion.ts; this
 * component drives them per animation frame.
 */
import { useEffect, useRef, useState } from 'react'

import duckFigure from '../assets/duck-figure.svg'
import { DuckFeet } from './DuckFeet'
import { catchUpSpeed, click, createMotion, step, WALK_SPEED, walkToward, type Motion } from './duckMotion'

/** What the duck is doing; duck.css animates the standing duck for each. */
type DuckPose = 'stand' | 'walk' | 'fly'

const EDGE_GAP = 12
const DUCKLINGS = 4
/** How far behind the one before it each duckling keeps, in pixels. */
const DUCKLING_GAP = 26
/** What a duckling can get stuck on. */
const SNAGS = 'h1, h2, h3, h4, p, li, figure, svg, img, pre, .home-head, .home-cta-button, .masthead-title'

interface Duckling {
  pos: { x: number; y: number }
  facing: 1 | -1
  pose: 'stand' | 'walk' | 'fly' | 'stuck'
  /** Stuck until this time; then free of snags until `freeUntil`. */
  stuckUntil: number
  freeUntil: number
}
/** Keep the walking pose this long after the last step, so steady scrolling reads as one walk. */
const WALK_LINGER_MS = 220

function topbarHeight(): number {
  return document.querySelector('.topbar')?.getBoundingClientRect().height ?? 0
}

export function RoamingDuck() {
  const el = useRef<HTMLDivElement>(null)
  const motion = useRef<Motion | null>(null)
  const [pose, setPose] = useState<DuckPose>('stand')
  const poseRef = useRef<DuckPose>('stand')
  const babies = useRef<(HTMLDivElement | null)[]>([])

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

    const start = motion.current.pos
    const ducklings: Duckling[] = Array.from({ length: DUCKLINGS }, (_, i) => ({
      pos: { x: start.x - (i + 1) * DUCKLING_GAP, y: start.y },
      facing: 1,
      pose: 'stand',
      stuckUntil: 0,
      freeUntil: 0,
    }))

    /** Move each duckling after the one ahead of it; it may snag on whatever it is crossing. */
    const moveDucklings = (lead: { x: number; y: number }, dt: number, now: number) => {
      ducklings.forEach((d, i) => {
        const ahead = i === 0 ? lead : ducklings[i - 1].pos
        const dx = ahead.x - d.pos.x
        const dy = ahead.y - d.pos.y
        const dist = Math.hypot(dx, dy)
        if (now < d.stuckUntil) {
          d.pose = 'stuck'
          return
        }
        if (dist <= DUCKLING_GAP || reduced) {
          if (reduced && dist > DUCKLING_GAP) {
            d.pos = { x: ahead.x - (dx / dist) * DUCKLING_GAP, y: ahead.y - (dy / dist) * DUCKLING_GAP }
          }
          d.pose = 'stand'
          return
        }
        const far = dist > window.innerWidth * 0.5
        const speed = far ? 760 : dist > 160 ? 420 : WALK_SPEED * 1.1
        const move = Math.min(speed * dt, dist - DUCKLING_GAP)
        d.pos = { x: d.pos.x + (dx / dist) * move, y: d.pos.y + (dy / dist) * move }
        if (Math.abs(dx) > 1) d.facing = dx > 0 ? 1 : -1
        d.pose = far ? 'fly' : 'walk'
        // Walking over a letter or a figure, it sometimes gets stuck there for a moment.
        if (!far && now > d.freeUntil && Math.random() < dt * 0.8) {
          const under = document.elementFromPoint(d.pos.x - window.scrollX, d.pos.y - window.scrollY - 6)
          if (under?.closest(SNAGS) && !under.closest('.topbar')) {
            d.stuckUntil = now + 1200 + Math.random() * 1400
            d.freeUntil = d.stuckUntil + 3000
          }
        }
      })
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
        if (target !== null) walkTarget = target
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

      const next: DuckPose = m.mode === 'fly' ? 'fly' : m.mode === 'walk' || walking ? 'walk' : 'stand'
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
      moveDucklings(m.pos, dt, now)
      ducklings.forEach((d, i) => {
        const baby = babies.current[i]
        if (!baby) return
        baby.style.transform = `translate3d(${d.pos.x - baby.offsetWidth / 2}px, ${d.pos.y - (d.pose === 'fly' ? 10 : 0) - baby.offsetHeight}px, 0)`
        baby.style.setProperty('--facing', String(d.facing))
        baby.className = `roaming-duck is-duckling is-${d.pose}`
      })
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
    <div className="duck-layer" aria-hidden>
      {Array.from({ length: DUCKLINGS }, (_, i) => (
        <div
          key={i}
          ref={(node) => {
            babies.current[i] = node
          }}
          className="roaming-duck is-duckling is-stand"
        >
          <div className="roaming-duck-flip">
            <div className="roaming-duck-body">
              <DuckFeet />
              <img src={duckFigure} alt="" className="roaming-duck-img" draggable={false} />
            </div>
          </div>
          <div className="roaming-duck-shadow" />
        </div>
      ))}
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
