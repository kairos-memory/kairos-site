/**
 * Where each section title's duck hides (PeekTitle.tsx). A title has five areas:
 *  - 'start': behind the first letter, sliding left;
 *  - 'front', 'middle', 'back': rising over a letter in the first, middle or last third of the title;
 *  - 'end': behind the last letter, sliding right.
 * On each page every area is used once before any repeats, and two titles in a row never use the same
 * area or neighbouring ones (start/front, front/middle, middle/back, back/end), so consecutive ducks are
 * never in the same part of the text. The order is shuffled with the page's id as the seed, so each page
 * has its own mix and it stays put between visits.
 *
 * A section can pin its duck (Section.duck in content/pages.ts), e.g. behind the end of one word,
 * peeking out to its right; the other titles are then arranged around it by the same rules.
 */

/**
 * 'start' and 'end' are the outer letters; a number from 0 to 1 is how far along the title to rise over
 * a letter; `{ rightOf: word }` hides behind that word's last letter and slides out to its right.
 */
export type PeekSpot = 'start' | 'end' | number | { rightOf: string }

export const ZONES = ['start', 'front', 'middle', 'back', 'end'] as const
export type Zone = (typeof ZONES)[number]

/** Points to rise over in each third, used in turn when an area comes round again. */
const POINTS: Record<'front' | 'middle' | 'back', number[]> = {
  front: [0.2, 0.12, 0.28],
  middle: [0.5, 0.42, 0.58],
  back: [0.8, 0.88, 0.72],
}

/** The area a spot is in. A `rightOf` spot needs the title, to find where its word ends. */
export function zoneOf(spot: PeekSpot, title = ''): Zone {
  if (spot === 'start' || spot === 'end') return spot
  const f = typeof spot === 'number' ? spot : rightOfIndex(title, spot.rightOf) / Math.max(1, title.length - 1)
  return f < 1 / 3 ? 'front' : f < 2 / 3 ? 'middle' : 'back'
}

/** The index of the last letter of `word` in `title`, or the title's last letter if the word is missing. */
export function rightOfIndex(title: string, word: string): number {
  const at = title.indexOf(word)
  return at < 0 ? title.length - 1 : at + word.length - 1
}

/** Areas next to each other on the line of text (or the same one). */
function tooClose(a: Zone, b: Zone): boolean {
  return Math.abs(ZONES.indexOf(a) - ZONES.indexOf(b)) <= 1
}

/** A small seeded random generator (mulberry32). */
function seededRandom(seed: string): () => number {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Picks an area for every title, depth first, in a seeded random order: each round of five titles uses
 * five different areas, no two titles in a row use the same or neighbouring areas, and pinned titles keep
 * their own area. A page of two or more titles gets both outer letters ('start' and 'end').
 */
function planZones(count: number, pinned: (Zone | undefined)[], random: () => number): Zone[] {
  const zones: Zone[] = []
  const roundOf = (i: number) => Math.floor(i / ZONES.length)
  const fill = (i: number): boolean => {
    if (i === count) return count < 2 || (zones.includes('start') && zones.includes('end'))
    const round = zones.filter((_, j) => roundOf(j) === roundOf(i))
    // Pinned titles later in this round hold their areas too.
    const heldLater = pinned.filter((z, j) => z && j > i && roundOf(j) === roundOf(i))
    const options = pinned[i] ? [pinned[i]!] : shuffle(ZONES, random)
    for (const zone of options) {
      if (round.includes(zone) || (!pinned[i] && heldLater.includes(zone))) continue
      if (i > 0 && tooClose(zones[i - 1], zone)) continue
      zones.push(zone)
      if (fill(i + 1)) return true
      zones.pop()
    }
    return false
  }
  if (fill(0)) return zones
  // No arrangement meets every rule (e.g. two pinned neighbours): fall back to pinned areas, else in turn.
  return Array.from({ length: count }, (_, i) => pinned[i] ?? ZONES[i % ZONES.length])
}

/**
 * One spot per section title on a page (see the rules at the top of this file). `pinned[i]` fixes
 * title i's spot.
 */
export function sectionSpots(pageId: string, titles: string[], pinned: (PeekSpot | undefined)[] = []): PeekSpot[] {
  const random = seededRandom(pageId)
  const zones = planZones(
    titles.length,
    titles.map((title, i) => (pinned[i] === undefined ? undefined : zoneOf(pinned[i]!, title))),
    random,
  )
  const used = { front: 0, middle: 0, back: 0 }
  return zones.map((zone, i) => {
    if (pinned[i] !== undefined) return pinned[i]!
    if (zone === 'start' || zone === 'end') return zone
    const points = POINTS[zone]
    return points[used[zone]++ % points.length]
  })
}

/** Narrow letters are too thin to hide behind; a duck rising over them would float. */
const HIDES_A_DUCK = /^[A-HK-Za-hkm-z0-9]$/

/**
 * The letter to rise over for a spot `f` along `text`: the letter nearest `f` within the same third
 * of the title, skipping spaces, punctuation and thin letters, and never the first or last letter
 * (those are 'start' and 'end'). Falls back to the nearest such letter anywhere.
 */
export function letterAt(text: string, f: number): number {
  const lo = 1
  const hi = text.length - 2
  const last = text.length - 1
  const want = Math.min(hi, Math.max(lo, Math.round(f * last)))
  const zone = zoneOf(f)
  const inZone = (i: number) => zoneOf(last > 0 ? Math.min(0.999, i / last) : 0) === zone
  const ok = (i: number) => i >= lo && i <= hi && HIDES_A_DUCK.test(text[i])
  for (const sameZone of [true, false]) {
    for (let d = 0; d <= text.length; d++) {
      for (const i of [want + d, want - d]) {
        if (ok(i) && (!sameZone || inZone(i))) return i
      }
    }
  }
  return want
}
