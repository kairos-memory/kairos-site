import { describe, expect, it } from 'vitest'

import { SCENES } from '../src/visuals/Visual'

const VISUAL = /^<\s*visual\b:?\s*(.*?)\s*>$/i

const files = import.meta.glob<string>('../src/content/case-study/*.md', { query: '?raw', import: 'default', eager: true })

/** Every `<visual: …>` line in the case study, with its file. */
const labels = Object.entries(files).flatMap(([file, text]) =>
  text
    .split('\n')
    .map((line) => VISUAL.exec(line.trim())?.[1])
    .filter((label): label is string => label !== undefined)
    .map((label) => ({ file: file.split('/').pop()!, label })),
)

describe('case study visuals', () => {
  it('finds the visual lines', () => {
    expect(labels.length).toBeGreaterThan(0)
  })

  it.each(labels)('$file: "$label" has its own scene', ({ label }) => {
    expect(SCENES.filter((s) => label.includes(s.match))).toHaveLength(1)
  })

  it('uses every scene', () => {
    const unused = SCENES.filter((s) => !labels.some(({ label }) => label.includes(s.match)))
    expect(unused.map((s) => s.match)).toEqual([])
  })
})
