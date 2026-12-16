/**
 * The roaming duck's movement rules, kept free of the DOM so they can be unit tested.
 *
 * - A click within `jumpReach` (twice the duck's height) is a hop; farther, up to half the viewport width, a walk
 *   along the ground; anything farther is a flight.
 * - A hop or walk always arrives before the duck moves again. Clicks made meanwhile wait: at most one waits,
 *   and a newer click replaces it, so the duck skips the clicks in between.
 * - A flight changes course to the newest click at once.
 * Positions are page pixels (the duck stays where it lands as the page scrolls); `pos` is the point
 * under the duck's feet.
 */

export interface Point {
  x: number
  y: number
}

export interface Trip {
  from: Point
  to: Point
  elapsed: number
  duration: number
  height: number
}

export interface Flight {
  vel: Point
  target: Point
}

export interface Motion {
  pos: Point
  mode: 'idle' | 'jump' | 'walk' | 'fly'
  /** Clicks closer than this (pixels) are a hop. */
  jumpReach: number
  trip: Trip | null
  flight: Flight | null
  /** The one click waiting for the current hop or walk to arrive. */
  pending: Point | null
  /** 1 = facing right, -1 = facing left. */
  facing: 1 | -1
  /** Visual lift for flights (pixels above `pos`), 0 on the ground. */
  lift: number
  /** The zigzag of the current walk, or null when not walking. */
  zig: Zig | null
}

export interface Zig {
  /** Where the walk started, and the edge of the zigzag nearest the page edge. */
  originX: number
  /** Which way the zigzag swings from the origin: toward the middle of the viewport. */
  dir: 1 | -1
  /** Distance walked so far, in pixels. */
  walked: number
}

const FLY_SPEED = 720
/** How fast the duck walks to a nearby click, in pixels per second. */
const CLICK_WALK_SPEED = 260
const ARRIVE_RADIUS = 4

/** The default hop reach: twice the height of a 50px duck. */
export const JUMP_REACH = 100

export function createMotion(pos: Point, jumpReach: number = JUMP_REACH): Motion {
  return { pos, jumpReach, mode: 'idle', trip: null, flight: null, pending: null, facing: 1, lift: 0, zig: null }
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function facingToward(from: Point, to: Point, current: 1 | -1): 1 | -1 {
  if (Math.abs(to.x - from.x) < 1) return current
  return to.x > from.x ? 1 : -1
}

function startMove(m: Motion, target: Point, viewportWidth: number): Motion {
  const d = distance(m.pos, target)
  const facing = facingToward(m.pos, target, m.facing)
  if (d < 1) return { ...m, pending: null }
  if (d < m.jumpReach) {
    return {
      ...m,
      mode: 'jump',
      facing,
      pending: null,
      trip: { from: m.pos, to: target, elapsed: 0, duration: 0.36 + d / 1400, height: 34 + d * 0.22 },
    }
  }
  if (d < viewportWidth * 0.5) {
    return {
      ...m,
      mode: 'walk',
      facing,
      pending: null,
      trip: {
        from: m.pos,
        to: target,
        elapsed: 0,
        duration: Math.max(0.25, d / CLICK_WALK_SPEED),
        height: 0,
      },
    }
  }
  // Take off with an upward kick so the flight curves instead of sliding in a straight line.
  return {
    ...m,
    mode: 'fly',
    facing,
    pending: null,
    flight: { vel: { x: (target.x - m.pos.x) * 0.4, y: -420 }, target },
  }
}

/** Apply a click (viewport coordinates) to the duck. */
export function click(m: Motion, target: Point, viewportWidth: number): Motion {
  m = { ...m, zig: null }
  if (m.mode === 'fly' && m.flight) {
    return { ...m, flight: { ...m.flight, target }, pending: null }
  }
  if (m.mode === 'walk' || m.mode === 'jump') {
    return { ...m, pending: target }
  }
  return startMove(m, target, viewportWidth)
}

/** A hop on the spot (the space bar). Only from standing: a hop, walk or flight already under way carries on. */
export function hop(m: Motion): Motion {
  if (m.mode !== 'idle') return m
  return { ...m, mode: 'jump', pending: null, zig: null, trip: { from: m.pos, to: m.pos, elapsed: 0, duration: 0.5, height: 56 } }
}

/**
 * Move the duck by (dx, dy) pixels, carried by the arrow keys. Standing, it steps; mid-hop, the hop carries it
 * along; walking or flying to a click, the keys wait.
 */
export function nudge(m: Motion, dx: number, dy: number): Motion {
  const facing: 1 | -1 = Math.abs(dx) > 0 ? (dx > 0 ? 1 : -1) : m.facing
  if (m.mode === 'idle') return { ...m, pos: { x: m.pos.x + dx, y: m.pos.y + dy }, facing, zig: null }
  if (m.mode === 'jump' && m.trip) {
    const move = (p: Point) => ({ x: p.x + dx, y: p.y + dy })
    return { ...m, facing, trip: { ...m.trip, from: move(m.trip.from), to: move(m.trip.to) } }
  }
  return m
}

/** Advance the duck by `dt` seconds. */
export function step(m: Motion, dt: number, viewportWidth: number): Motion {
  if ((m.mode === 'walk' || m.mode === 'jump') && m.trip) {
    const j = { ...m.trip, elapsed: m.trip.elapsed + dt }
    const t = Math.min(1, j.elapsed / j.duration)
    const arc = 4 * t * (1 - t) * j.height
    const pos = {
      x: j.from.x + (j.to.x - j.from.x) * t,
      y: j.from.y + (j.to.y - j.from.y) * t - arc,
    }
    if (t < 1) return { ...m, pos, trip: j }
    const landed: Motion = { ...m, pos: j.to, mode: 'idle', trip: null, lift: 0 }
    return landed.pending ? startMove(landed, landed.pending, viewportWidth) : landed
  }

  if (m.mode === 'fly' && m.flight) {
    const { target } = m.flight
    const dx = target.x - m.pos.x
    const dy = target.y - m.pos.y
    const d = Math.hypot(dx, dy)
    if (d < ARRIVE_RADIUS) {
      return { ...m, pos: target, mode: 'idle', flight: null, lift: 0 }
    }
    // Steer toward the target, slowing down on the approach.
    const speed = Math.min(FLY_SPEED, d * 3.2 + 40)
    const desired = { x: (dx / d) * speed, y: (dy / d) * speed }
    const k = Math.min(1, dt * 6)
    const vel = { x: m.flight.vel.x + (desired.x - m.flight.vel.x) * k, y: m.flight.vel.y + (desired.y - m.flight.vel.y) * k }
    let pos = { x: m.pos.x + vel.x * dt, y: m.pos.y + vel.y * dt }
    // Never overshoot the landing spot within one frame.
    if (Math.hypot(pos.x - m.pos.x, pos.y - m.pos.y) >= d) pos = target
    const facing = Math.abs(vel.x) > 20 ? (vel.x > 0 ? 1 : -1) : m.facing
    return { ...m, pos, facing, lift: Math.min(18, d * 0.08), flight: { target, vel } }
  }

  return m
}

/** Walking speed along its path while any of the duck is on screen, in CSS pixels per second. */
export const WALK_SPEED = 200
/** Running speed along its path while the duck is entirely off screen. */
export const RUN_SPEED = 800
/** Sideways swing of the zigzag, in pixels. */
export const ZIG_WIDTH = 18
/** Distance walked (vertically) for one full zig and zag. */
const ZIG_PERIOD = 64
/** Path length per pixel of vertical travel: the zigzag adds sideways distance. */
const ZIG_STRETCH = Math.hypot(1, (2 * ZIG_WIDTH) / ZIG_PERIOD)
/** The longest the duck may stay entirely off screen, in seconds. */
export const MAX_OFFSCREEN_SECONDS = 5

/**
 * Speed (along its path) for a duck that is entirely off screen: RUN_SPEED, or faster when that would
 * not bring it back on screen before MAX_OFFSCREEN_SECONDS have passed since it left.
 * `distance` is how far (vertically) it still has to go to reach the screen edge.
 */
export function catchUpSpeed(distance: number, secondsOffscreen: number): number {
  const secondsLeft = Math.max(0.05, MAX_OFFSCREEN_SECONDS - secondsOffscreen)
  return Math.max(RUN_SPEED, (distance / secondsLeft) * ZIG_STRETCH)
}

/**
 * Walk an idle duck toward `targetY` (page coordinates) at walking pace, in a tight zigzag: it swings
 * sideways toward the middle of the viewport and back while it travels. It keeps facing the same way
 * (the waddle is drawn by duck.css). The zigzag carries on across calls until the caller clears `zig`.
 * Used to bring the duck back into view after the page scrolls away from it.
 */
export function walkToward(m: Motion, targetY: number, dt: number, viewportWidth: number, speed: number = WALK_SPEED): Motion {
  const dy = targetY - m.pos.y
  if (m.mode !== 'idle' || Math.abs(dy) < 1) return m
  const zig: Zig = m.zig ?? { originX: m.pos.x, dir: m.pos.x > viewportWidth / 2 ? -1 : 1, walked: 0 }
  // `speed` is along the zigzag path, so the vertical part is a little slower.
  let step = Math.min(Math.abs(dy), (speed / ZIG_STRETCH) * dt)
  // Finish exactly on the target rather than stopping a fraction of a pixel short.
  if (Math.abs(dy) - step < 1) step = Math.abs(dy)
  const walked = zig.walked + step
  // Triangle wave 0 → 1 → 0 over one period.
  const phase = (walked % ZIG_PERIOD) / ZIG_PERIOD
  const swing = phase < 0.5 ? phase * 2 : 2 - phase * 2
  return {
    ...m,
    pos: { x: zig.originX + zig.dir * ZIG_WIDTH * swing, y: m.pos.y + Math.sign(dy) * step },
    zig: { ...zig, walked },
  }
}
