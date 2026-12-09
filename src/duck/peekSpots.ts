/**
 * Where each section title's duck hides (PeekTitle.tsx): at the start of the title, sliding out to the left
 * past its first letter, or at the end, sliding out to the right past its last letter. Titles in a row
 * alternate between the two, so every page with two or more sections has both. Which side a page begins on
 * comes from its id, so each page has its own order and it stays put between visits.
 *
 * A section can pin its duck (Section.duck in content/pages.ts) behind the end of one word, sliding out to its
 * right; that counts as an end duck, and the other titles alternate around it.
 */

/**
 * 'start' and 'end' are the outer letters; `{ rightOf: word }` hides behind that word's last letter and slides
 * out to its right.
 */
export type PeekSpot = 'start' | 'end' | { rightOf: string }

type Side = 'start' | 'end'

/** Which way a spot's duck slides out: left from the start, or right from the end of a word. */
export function sideOf(spot: PeekSpot): Side {
  return spot === 'start' ? 'start' : 'end'
}

const other = (side: Side): Side => (side === 'start' ? 'end' : 'start')

/** The index of the last letter of `word` in `title`, or the title's last letter if the word is missing. */
export function rightOfIndex(title: string, word: string): number {
  const at = title.indexOf(word)
  return at < 0 ? title.length - 1 : at + word.length - 1
}

/** One spot per section title on a page (see the rules at the top of this file). `pinned[i]` fixes title i's spot. */
export function sectionSpots(pageId: string, titles: string[], pinned: (PeekSpot | undefined)[] = []): PeekSpot[] {
  // The first pinned title decides which side the even-numbered titles get; with no pin the page's id does.
  const firstPin = pinned.findIndex((spot) => spot !== undefined)
  const pageSide: Side = [...pageId].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 2 ? 'end' : 'start'
  const pinSide = firstPin < 0 ? pageSide : sideOf(pinned[firstPin]!)
  const evenSide = firstPin % 2 === 1 ? other(pinSide) : pinSide
  return titles.map((_, i) => pinned[i] ?? (i % 2 === 0 ? evenSide : other(evenSide)))
}
