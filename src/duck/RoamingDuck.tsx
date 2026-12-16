/**
 * The duck that travels with the reader. It lives in page coordinates: it lands exactly where the
 * reader clicks and stays there as the page scrolls. The screen edges push it: once a scroll takes
 * any of it past the top or bottom edge, it walks back until it is fully inside that edge, and no
 * further. So scrolling down keeps it at the top of the screen, and scrolling up faster than it walks
 * leaves it at the bottom once it catches up. It walks at 200px/s while any of it is on screen, and
 * runs at 800px/s while it is entirely off screen, faster if needed so it is never off screen for more
 * than 5 seconds (speeds in duckMotion.ts).
 *
 * Ducklings follow it in a line, each a little behind the one before, flying when they are more than half the screen
 * away; when it stops they gather round it. On some trips one duckling, picked at random, is clumsy: while walking (never flying or standing) over a
 * letter of the page's text it may get stuck there, wobbling. The ones behind walk round it and carry on; once the
 * rest have gathered round the resting duck, it frees itself and waddles back to the end of the line.
 *
 * Holding the mouse button and dragging, the ducks follow the pointer. The arrow keys walk the duck and the space bar
 * makes it hop. Every click on the page quacks (quack.ts).
 *
 * The layer sits over the page content and lets every click through. Movement rules live in duckMotion.ts; this
 * component drives them per animation frame.
 */
import { useEffect, useRef, useState } from 'react'

import { Duck, type DuckPose, type DuckProp } from './Duck'
import { quack } from './quack'
import { catchUpSpeed, click, createMotion, hop, nudge, step, WALK_SPEED, walkToward, type Motion } from './duckMotion'

const EDGE_GAP = 12
const DUCKLINGS = 4
/** How far behind the one before it each duckling keeps, in pixels. */
const DUCKLING_GAP = 26
/** What each duckling carries. */
const PROPS: DuckProp[] = ['dumbbell', 'grill', 'volleyball', 'cigar']

/**
 * Fresh spots round the resting duck's feet for the ducklings to gather on: random points on a flat ring round
 * her, kept apart so no two ducklings stand on each other.
 */
function huddleSpots(): { x: number; y: number }[] {
  const spots: { x: number; y: number }[] = []
  for (let tries = 0; spots.length < DUCKLINGS && tries < 200; tries++) {
    const angle = Math.random() * Math.PI * 2
    const reach = 0.75 + Math.random() * 0.5
    const spot = { x: Math.cos(angle) * 34 * reach, y: Math.sin(angle) * 14 * reach + 4 }
    if (spots.every((o) => Math.hypot(o.x - spot.x, o.y - spot.y) > 16)) spots.push(spot)
  }
  while (spots.length < DUCKLINGS) spots.push({ x: (spots.length % 2 ? 1 : -1) * 40, y: 6 })
  return spots
}

/** The numbers 0 to n - 1 in a random order. */
function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
/** Chance that a trip has one clumsy duckling, which may get stuck on the text it crosses. */
const CLUMSY_CHANCE = 0.5
/** How long the group must have been gathered round the duck before a stuck duckling frees itself. */
const GATHERED_MS = 700

interface Duckling {
  pos: { x: number; y: number }
  facing: 1 | -1
  pose: 'stand' | 'walk' | 'fly' | 'stuck'
  stuck: boolean
  /** Freed from a snag and waddling back to the group: it walks, however far away the group is. */
  rejoining: boolean
}

/** Whether a page point (viewport coordinates) is on a letter of the page's text, not in a figure or the top bar. */
function onText(x: number, y: number): boolean {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
  }
  let node: Node | null = null
  let offset = 0
  if (doc.caretPositionFromPoint) {
    const p = doc.caretPositionFromPoint(x, y)
    node = p?.offsetNode ?? null
    offset = p?.offset ?? 0
  } else if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(x, y)
    node = r?.startContainer ?? null
    offset = r?.startOffset ?? 0
  }
  if (!node || node.nodeType !== Node.TEXT_NODE || !node.parentElement) return false
  if (node.parentElement.closest('svg, figure, .topbar, .duck-layer, button')) return false
  const text = node.textContent ?? ''
  // The caret lands beside the nearest letter; check the point is on that letter (or the one before it).
  const range = document.createRange()
  for (const i of [offset, offset - 1]) {
    if (i < 0 || i >= text.length || !text[i].trim()) continue
    range.setStart(node, i)
    range.setEnd(node, i + 1)
    const b = range.getBoundingClientRect()
    if (x >= b.left - 2 && x <= b.right + 2 && y >= b.top && y <= b.bottom) return true
  }
  return false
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
      stuck: false,
      rejoining: false,
    }))
    /** The line, front to back. A freed duckling joins at the back. */
    let order = shuffled(DUCKLINGS)
    /** Where each duckling stands when gathered round the resting duck; new spots each time she stops. */
    let huddle = huddleSpots()
    let wasResting = true
    /** The duckling that may get stuck on this trip, if any. */
    let clumsy: number | null = null
    /** Since when the rest of the group has been gathered round the resting duck. */
    let gatheredSince: number | null = null

    /** A click starts a trip: now and then one duckling, picked at random, is the clumsy one. */
    const startTrip = () => {
      const anyStuck = ducklings.some((d) => d.stuck)
      clumsy = !reduced && !anyStuck && Math.random() < CLUMSY_CHANCE ? Math.floor(Math.random() * DUCKLINGS) : null
      // A new trip, a new order to follow her in.
      order = shuffled(DUCKLINGS)
    }

    /**
     * Move the ducklings in a line behind the duck. A stuck duckling drops out of the line: the ones behind it
     * close up, walk round it and carry on. Once the rest have gathered round the resting duck, it frees itself
     * and waddles back to the end of the line.
     */
    const moveDucklings = (lead: { x: number; y: number }, leadResting: boolean, dt: number, now: number) => {
      if (leadResting && !wasResting) huddle = huddleSpots()
      wasResting = leadResting
      const line = order.filter((i) => !ducklings[i].stuck)
      let allClose = true
      line.forEach((i, k) => {
        const d = ducklings[i]
        // In a line while the duck is on the move; gathered round her once she rests.
        const slot = huddle[i]
        const ahead = leadResting ? { x: lead.x + slot.x, y: lead.y + slot.y } : k === 0 ? lead : ducklings[line[k - 1]].pos
        const gap = leadResting ? 0 : DUCKLING_GAP
        const dx = ahead.x - d.pos.x
        const dy = ahead.y - d.pos.y
        const dist = Math.hypot(dx, dy)
        if (dist <= gap + 2 || reduced) {
          if (reduced && dist > gap) d.pos = { x: ahead.x - (dx / dist) * gap, y: ahead.y - (dy / dist) * gap }
          // Gathered: face the duck.
          if (leadResting && Math.abs(lead.x - d.pos.x) > 1) d.facing = lead.x > d.pos.x ? 1 : -1
          d.pose = 'stand'
          d.rejoining = false
          return
        }
        allClose = false
        // Fly after the group when it is more than half the screen away, except when waddling back from a snag.
        const far = !d.rejoining && dist > window.innerWidth * 0.5
        const speed = far ? 760 : d.rejoining ? WALK_SPEED * 1.3 : dist > 160 ? 420 : WALK_SPEED * 1.1
        const move = Math.min(speed * dt, dist - gap)
        let pos = { x: d.pos.x + (dx / dist) * move, y: d.pos.y + (dy / dist) * move }
        // Step round a stuck duckling rather than through it.
        for (const other of ducklings) {
          if (!other.stuck) continue
          const ox = pos.x - other.pos.x
          const oy = pos.y - other.pos.y
          const od = Math.hypot(ox, oy)
          if (od < DUCKLING_GAP) {
            // Sideways, across the direction of travel, on whichever side it is already leaning.
            const side = ox * -dy + oy * dx >= 0 ? 1 : -1
            const push = (DUCKLING_GAP - od) * 0.6
            pos = { x: pos.x + (-dy / dist) * push * side, y: pos.y + (dx / dist) * push * side }
          }
        }
        d.pos = pos
        if (Math.abs(dx) > 1) d.facing = dx > 0 ? 1 : -1
        d.pose = far ? 'fly' : 'walk'
        if (i === clumsy && !far && onText(pos.x - window.scrollX, pos.y - window.scrollY - 4) && Math.random() < dt * 4) {
          d.stuck = true
          d.pose = 'stuck'
          clumsy = null
        }
      })

      const gathered = leadResting && allClose
      gatheredSince = gathered ? (gatheredSince ?? now) : null
      for (const i of order) {
        const d = ducklings[i]
        if (!d.stuck) continue
        d.pose = 'stuck'
        if (gatheredSince !== null && now - gatheredSince > GATHERED_MS) {
          d.stuck = false
          d.rejoining = true
          order = [...order.filter((j) => j !== i), i]
          gatheredSince = null
        }
      }
    }

    /** Send the duck to a point (viewport coordinates): a hop, a walk or a flight, by distance. */
    const sendTo = (clientX: number, clientY: number) => {
      if (!motion.current) return
      const target = clampToPage({ x: clientX + window.scrollX, y: clientY + window.scrollY })
      followScroll = false
      walkTarget = null
      // A click within twice the duck's height is a hop.
      const current = { ...motion.current, jumpReach: 2 * duckHeight() }
      motion.current = reduced ? createMotion(target) : click(current, target, window.innerWidth)
    }

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || !motion.current) return
      // The click that switches the duck on (or off) is not a request to move.
      if (e.target instanceof Element && e.target.closest('[data-duck-toggle]')) return
      // Every click on the page gets a quack.
      quack()
      // The end of a drag: the ducks were following it already.
      if (dragged) {
        dragged = false
        return
      }
      // Selecting text is not a request to move.
      const sel = window.getSelection()
      if (sel && !sel.isCollapsed) return
      sendTo(e.clientX, e.clientY)
      startTrip()
    }

    /*
     * Holding the mouse button down and dragging: the ducks follow the pointer. The duck heads for where the
     * pointer is now each time it finishes a hop or walk (a flight turns toward it at once).
     */
    let pressed: { x: number; y: number } | null = null
    let dragAt: { x: number; y: number } | null = null
    let dragged = false
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      if (e.target instanceof Element && e.target.closest('[data-duck-toggle]')) return
      pressed = { x: e.clientX, y: e.clientY }
      dragged = false
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!pressed) return
      if (!dragged && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 8) return
      if (!dragged) startTrip()
      dragged = true
      dragAt = { x: e.clientX, y: e.clientY }
    }
    const onPointerUp = () => {
      pressed = null
      dragAt = null
    }

    /*
     * The keyboard: the arrow keys walk the duck, the space bar makes it hop. Not while typing in a field, and not
     * the space bar on a focused button or link, which it presses.
     */
    const ARROWS: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }
    const held = new Set<string>()
    const typing = (e: KeyboardEvent) =>
      e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]') !== null
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e) || !motion.current) return
      if (e.key in ARROWS) {
        e.preventDefault()
        held.add(e.key)
        followScroll = false
        walkTarget = null
        if (!e.repeat) startTrip()
      } else if (e.key === ' ' && !(e.target instanceof Element && e.target.closest('button, a, summary'))) {
        e.preventDefault()
        if (!e.repeat) motion.current = reduced ? motion.current : hop(motion.current)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => held.delete(e.key)
    const onBlur = () => held.clear()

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
      if (dragAt && motion.current && (motion.current.mode === 'idle' || motion.current.mode === 'fly')) {
        const p = motion.current.mode === 'fly' ? motion.current.flight!.target : motion.current.pos
        const to = { x: dragAt.x + window.scrollX, y: dragAt.y + window.scrollY }
        if (Math.hypot(to.x - p.x, to.y - p.y) > 4) sendTo(dragAt.x, dragAt.y)
      }
      let m = motion.current!
      if (held.size) {
        let dx = 0
        let dy = 0
        held.forEach((key) => {
          dx += ARROWS[key][0]
          dy += ARROWS[key][1]
        })
        const len = Math.hypot(dx, dy)
        if (len) {
          const before = m.pos
          m = nudge(m, (dx / len) * WALK_SPEED * dt, (dy / len) * WALK_SPEED * dt)
          // Keep it on the page and in view below the top bar.
          const v = view()
          const h = duckHeight()
          const pos = clampToPage({ x: m.pos.x, y: Math.min(v.bottom - EDGE_GAP, Math.max(v.top + h + EDGE_GAP, m.pos.y)) })
          if (m.mode === 'idle') m = { ...m, pos }
          if (m.pos !== before && m.mode === 'idle') lastStep = now
        }
      }
      m = step(m, dt, window.innerWidth)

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

      const next: DuckPose =
        m.mode === 'fly' ? 'fly' : m.mode === 'jump' ? 'jump' : m.mode === 'walk' || walking ? 'walk' : 'stand'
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
      moveDucklings(m.pos, m.mode === 'idle' && !walking, dt, now)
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
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('click', onClick)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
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
              <Duck prop={PROPS[i]} />
            </div>
          </div>
          <div className="roaming-duck-shadow" />
        </div>
      ))}
      <div ref={el} className={`roaming-duck is-${pose}`}>
        <div className="roaming-duck-flip">
          <div className="roaming-duck-body">
            <Duck pose={pose} />
          </div>
        </div>
        <div className="roaming-duck-shadow" />
      </div>
    </div>
  )
}
