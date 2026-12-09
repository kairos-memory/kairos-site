import { describe, expect, it } from 'vitest'

import { fieldCounts, parallaxOffset, STAR_LAYERS } from '../src/components/starField'

describe('star field', () => {
  it('keeps the dashboard star count across its layers', () => {
    const { stars } = fieldCounts(1440, 900)
    const split = STAR_LAYERS.reduce((sum, layer) => sum + Math.round(stars * layer.share), 0)
    expect(Math.abs(split - stars)).toBeLessThanOrEqual(1)
  })

  it('moves nearer layers faster', () => {
    const rates = STAR_LAYERS.map((layer) => layer.rate)
    expect(rates).toEqual([...rates].sort((a, b) => a - b))
    expect(rates[0]).toBeGreaterThan(0)
  })

  it('wraps the offset round within one tile', () => {
    expect(parallaxOffset(0, 0.2, 900)).toBe(0)
    expect(parallaxOffset(1000, 0.2, 900)).toBeCloseTo(200)
    expect(parallaxOffset(5000, 0.2, 900)).toBeCloseTo(100)
    // A rubber-band overscroll above the top of the page stays inside the tile.
    expect(parallaxOffset(-100, 0.2, 900)).toBeCloseTo(880)
    expect(parallaxOffset(500, 0.2, 0)).toBe(0)
  })
})
