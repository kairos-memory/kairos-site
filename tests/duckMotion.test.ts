import { describe, expect, it } from 'vitest'

import {
  catchUpSpeed,
  click,
  createMotion,
  hop,
  nudge,
  MAX_OFFSCREEN_SECONDS,
  RUN_SPEED,
  step,
  walkToward,
  WALK_SPEED,
  ZIG_WIDTH,
  type Motion,
} from '../src/duck/duckMotion'

const W = 1000

function run(m: Motion, seconds: number): Motion {
  let cur = m
  for (let t = 0; t < seconds; t += 1 / 60) cur = step(cur, 1 / 60, W)
  return cur
}

describe('duck motion', () => {
  it('hops to clicks within twice its height', () => {
    const m = click(createMotion({ x: 100, y: 500 }, 100), { x: 160, y: 500 }, W)
    expect(m.mode).toBe('jump')
    const done = run(m, 1)
    expect(done.mode).toBe('idle')
    expect(done.pos).toEqual({ x: 160, y: 500 })
  })

  it('hops on the spot and lands where it stood', () => {
    const m = hop(createMotion({ x: 100, y: 500 }))
    expect(m.mode).toBe('jump')
    expect(run(m, 1).pos).toEqual({ x: 100, y: 500 })
  })

  it('steps with the arrow keys, and is carried along mid-hop', () => {
    expect(nudge(createMotion({ x: 100, y: 500 }), -10, 0).pos).toEqual({ x: 90, y: 500 })
    const landed = run(nudge(hop(createMotion({ x: 100, y: 500 })), 20, 0), 1)
    expect(landed.pos).toEqual({ x: 120, y: 500 })
  })

  it('flies to clicks more than half the width away', () => {
    expect(click(createMotion({ x: 100, y: 500 }), { x: 700, y: 500 }, W).mode).toBe('fly')
  })

  it('walks to clicks less than half the width away', () => {
    const m = click(createMotion({ x: 100, y: 500 }), { x: 400, y: 500 }, W)
    expect(m.mode).toBe('walk')
    const done = run(m, 2)
    expect(done.mode).toBe('idle')
    expect(done.pos).toEqual({ x: 400, y: 500 })
  })

  it('flies to clicks half the width away or more', () => {
    const m = click(createMotion({ x: 100, y: 500 }), { x: 800, y: 200 }, W)
    expect(m.mode).toBe('fly')
    const done = run(m, 5)
    expect(done.mode).toBe('idle')
    expect(done.pos).toEqual({ x: 800, y: 200 })
  })

  it('finishes a walk before taking the next click', () => {
    let m = click(createMotion({ x: 100, y: 500 }), { x: 300, y: 500 }, W)
    m = step(m, 0.1, W)
    m = click(m, { x: 350, y: 400 }, W)
    expect(m.mode).toBe('walk')
    expect(m.trip?.to).toEqual({ x: 300, y: 500 })
    expect(m.pending).toEqual({ x: 350, y: 400 })
  })

  it('skips the middle click when a third arrives mid-walk', () => {
    let m = click(createMotion({ x: 100, y: 500 }), { x: 300, y: 500 }, W)
    m = click(m, { x: 350, y: 400 }, W)
    m = click(m, { x: 420, y: 300 }, W)
    expect(m.pending).toEqual({ x: 420, y: 300 })
    // First landing goes to the first click; the next move heads for the newest one.
    let landed = m
    while (landed.trip?.to.x === 300) landed = step(landed, 1 / 60, W)
    expect(landed.trip?.to).toEqual({ x: 420, y: 300 })
    const done = run(landed, 3)
    expect(done.pos).toEqual({ x: 420, y: 300 })
  })

  it('changes course mid-flight', () => {
    let m = click(createMotion({ x: 50, y: 500 }), { x: 900, y: 500 }, W)
    m = run(m, 0.2)
    m = click(m, { x: 100, y: 100 }, W)
    expect(m.mode).toBe('fly')
    expect(m.pending).toBeNull()
    const done = run(m, 6)
    expect(done.pos).toEqual({ x: 100, y: 100 })
  })

  it('walks an idle duck to the target height and no further', () => {
    let m = createMotion({ x: 200, y: 100 })
    for (let i = 0; i < 240; i++) m = walkToward(m, 600, 1 / 60, W)
    expect(m.pos.y).toBe(600)
  })

  it.each([
    ['walks', WALK_SPEED, undefined],
    ['runs', RUN_SPEED, RUN_SPEED],
  ])('%s at its speed along the zigzag path and no faster', (_, expected, speed) => {
    let m = createMotion({ x: 200, y: 100 })
    let path = 0
    for (let i = 0; i < 60; i++) {
      const next = walkToward(m, 50000, 1 / 60, W, speed)
      path += Math.hypot(next.pos.x - m.pos.x, next.pos.y - m.pos.y)
      m = next
    }
    expect(path).toBeLessThanOrEqual(expected + 1)
    expect(path).toBeGreaterThan(expected * 0.95)
  })

  it('zigzags tightly toward the middle of the viewport without turning around', () => {
    let m = createMotion({ x: 200, y: 100 })
    const xs: number[] = []
    for (let i = 0; i < 60; i++) {
      m = walkToward(m, 5000, 1 / 60, W)
      xs.push(m.pos.x)
      expect(m.facing).toBe(1)
    }
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(200)
    expect(Math.max(...xs)).toBeGreaterThan(200 + ZIG_WIDTH * 0.8)
    expect(Math.max(...xs)).toBeLessThanOrEqual(200 + ZIG_WIDTH)
    // Several zigs in one second of walking.
    const turns = xs.slice(1, -1).filter((x, i) => (x - xs[i]) * (xs[i + 2] - x) < 0).length
    expect(turns).toBeGreaterThanOrEqual(4)
  })

  it('swings left from the right half of the viewport', () => {
    let m = createMotion({ x: 900, y: 100 })
    for (let i = 0; i < 3; i++) m = walkToward(m, 2000, 1 / 60, W)
    expect(m.pos.x).toBeLessThan(900)
  })

  it('does not walk back into view mid-walk', () => {
    const m = click(createMotion({ x: 100, y: 500 }), { x: 300, y: 500 }, W)
    expect(walkToward(m, 900, 0.1, W)).toBe(m)
  })
  it('runs at the normal running speed when that gets back on screen in time', () => {
    expect(catchUpSpeed(400, 0)).toBe(RUN_SPEED)
  })

  it('runs faster when needed to be back on screen within the time limit', () => {
    let m = createMotion({ x: 200, y: 0 })
    const target = 6000
    let t = 0
    while (m.pos.y < target && t < 10) {
      m = walkToward(m, target, 1 / 60, W, catchUpSpeed(target - m.pos.y, t))
      t += 1 / 60
    }
    expect(t).toBeLessThanOrEqual(MAX_OFFSCREEN_SECONDS + 0.05)
  })
})
