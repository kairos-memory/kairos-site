import { describe, expect, it } from 'vitest'

import { pages } from '../src/content/pages'
import { letterAt, rightOfIndex, sectionSpots, ZONES, zoneOf, type PeekSpot, type Zone } from '../src/duck/peekSpots'

/** Each page's real section titles and pinned ducks, plus longer made-up pages to exercise repeats. */
const cases: { id: string; titles: string[]; pinned: (PeekSpot | undefined)[] }[] = [
  ...pages.map((p) => ({ id: p.id, titles: p.sections.map((s) => s.title), pinned: p.sections.map((s) => s.duck) })),
  { id: 'long-a', titles: Array.from({ length: 12 }, (_, i) => `Section Title ${i}`), pinned: [] },
  { id: 'long-b', titles: Array.from({ length: 17 }, (_, i) => `Another Heading ${i}`), pinned: [] },
  {
    id: 'pinned',
    titles: ['Alpha Beta', 'Gamma Delta', 'Future Work', 'Epsilon Zeta', 'Eta Theta'],
    pinned: [, , { rightOf: 'Future' }],
  },
]

/** The area a title's duck actually lands in: the letter it rises over, not just the requested point. */
function landedZone(title: string, spot: PeekSpot): Zone {
  if (typeof spot !== 'number') return zoneOf(spot, title)
  return zoneOf(Math.min(0.999, letterAt(title, spot) / (title.length - 1)))
}

describe('sectionSpots', () => {
  it.each(cases)('$id: every area is used once before any area repeats', ({ id, titles, pinned }) => {
    const zones = sectionSpots(id, titles, pinned).map((spot, i) => zoneOf(spot, titles[i]))
    for (let start = 0; start < zones.length; start += ZONES.length) {
      const round = zones.slice(start, start + ZONES.length)
      expect(new Set(round).size).toBe(round.length)
    }
  })

  it.each(cases)('$id: titles in a row never use the same or neighbouring areas', ({ id, titles, pinned }) => {
    const zones = sectionSpots(id, titles, pinned).map((spot, i) => landedZone(titles[i], spot))
    for (let i = 1; i < zones.length; i++) {
      const gap = Math.abs(ZONES.indexOf(zones[i]) - ZONES.indexOf(zones[i - 1]))
      expect(gap, `${titles[i - 1]} (${zones[i - 1]}) → ${titles[i]} (${zones[i]})`).toBeGreaterThan(1)
    }
  })

  it.each(cases.filter((c) => c.titles.length >= 2))(
    '$id: has a first-letter duck and a last-letter duck',
    ({ id, titles, pinned }) => {
      const spots = sectionSpots(id, titles, pinned)
      expect(spots).toContain('start')
      expect(spots).toContain('end')
    },
  )

  it('keeps pinned spots', () => {
    const spots = sectionSpots('pinned', ['Alpha Beta', 'Gamma Delta', 'Future Work'], [, , { rightOf: 'Future' }])
    expect(spots[2]).toEqual({ rightOf: 'Future' })
  })

  it("pins the case study's Future Work duck behind the 'e' of Future", () => {
    const page = pages.find((p) => p.id === 'case-study')!
    const i = page.sections.findIndex((s) => s.id === 'future-work')
    const spots = sectionSpots(
      page.id,
      page.sections.map((s) => s.title),
      page.sections.map((s) => s.duck),
    )
    expect(spots[i]).toEqual({ rightOf: 'Future' })
    expect('Future Work'[rightOfIndex('Future Work', 'Future')]).toBe('e')
  })

  it('gives each page its own order', () => {
    const titles = ['One Title', 'Two Title', 'Three Title', 'Four Title']
    const orders = new Set(
      ['case-study', 'guides', 'api'].map((id) =>
        sectionSpots(id, titles)
          .map((s) => zoneOf(s))
          .join(),
      ),
    )
    expect(orders.size).toBeGreaterThan(1)
  })
})

describe('letterAt', () => {
  it('stays in the requested third of the title', () => {
    expect(zoneOf(letterAt('Benchmarking', 0.2) / 11)).toBe('front')
    expect(zoneOf(letterAt('Benchmarking', 0.5) / 11)).toBe('middle')
    expect(zoneOf(Math.min(0.999, letterAt('Benchmarking', 0.8) / 11))).toBe('back')
  })

  it('skips spaces and thin letters', () => {
    const i = letterAt('Solution Space', 0.5)
    expect(/[a-hkm-zA-HK-Z]/.test('Solution Space'[i])).toBe(true)
  })
})
