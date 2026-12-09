import { describe, expect, it } from 'vitest'

import { pages } from '../src/content/pages'
import { rightOfIndex, sectionSpots, sideOf, type PeekSpot } from '../src/duck/peekSpots'

/** Each page's real section titles and pinned ducks, plus made-up pages to exercise pins. */
const cases: { id: string; titles: string[]; pinned: (PeekSpot | undefined)[] }[] = [
  ...pages.map((p) => ({ id: p.id, titles: p.sections.map((s) => s.title), pinned: p.sections.map((s) => s.duck) })),
  { id: 'long', titles: Array.from({ length: 12 }, (_, i) => `Section Title ${i}`), pinned: [] },
  {
    id: 'pinned',
    titles: ['Alpha Beta', 'Gamma Delta', 'Future Work', 'Epsilon Zeta', 'Eta Theta'],
    pinned: [, , { rightOf: 'Future' }],
  },
  {
    id: 'pinned-odd',
    titles: ['Alpha Beta', 'Future Work', 'Gamma Delta', 'Epsilon Zeta'],
    pinned: [, { rightOf: 'Future' }],
  },
]

describe('sectionSpots', () => {
  it.each(cases)('$id: ducks only slide out from the start or the end of a word', ({ id, titles, pinned }) => {
    for (const spot of sectionSpots(id, titles, pinned)) {
      expect(spot === 'start' || spot === 'end' || typeof spot === 'object').toBe(true)
    }
  })

  it.each(cases)('$id: titles in a row alternate sides', ({ id, titles, pinned }) => {
    const sides = sectionSpots(id, titles, pinned).map(sideOf)
    for (let i = 1; i < sides.length; i++) expect(sides[i]).not.toBe(sides[i - 1])
  })

  it.each(cases.filter((c) => c.titles.length >= 2))('$id: has a start duck and an end duck', ({ id, titles, pinned }) => {
    const sides = sectionSpots(id, titles, pinned).map(sideOf)
    expect(sides).toContain('start')
    expect(sides).toContain('end')
  })

  it.each(cases)('$id: keeps pinned spots', ({ id, titles, pinned }) => {
    const spots = sectionSpots(id, titles, pinned)
    pinned.forEach((spot, i) => spot && expect(spots[i]).toEqual(spot))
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
})
