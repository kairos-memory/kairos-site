/**
 * The landing page's map of how Kairos works, laid out as a timeline as on the team's write-up site: what Kairos is,
 * then the path a memory takes down the page, from the episodes it ingests, through Graphiti and the bi-temporal
 * graph's facts, to search, the HTTP API, and the MCP server and Python SDK that AI agents use. It opens with the
 * dashboard graph explorer's reveal (dashboard/src/features/graphs/reveal.ts): the focus shows at once, the other
 * parts fade in one after another, and each line draws from the part before once both its ends are shown, its label
 * fading in as the line reaches it. It plays once, when the page opens.
 */
import type { CSSProperties } from 'react'

import type { Tone } from './scenes'

/** A new part starts fading in this often (ms). */
const STEP = 300
/** How long one part takes to fade in (ms). */
const FADE = 300
/** A line starts this long after both its ends are shown (ms). */
const LINE_AFTER = 150
/** How long one line takes to draw (ms). */
const LINE_DRAW = 500

const FOCUS_R = 34
const R = 16

interface Part {
  id: string
  name: string
  tone: Tone
}

/**
 * The focus first, then the parts in the order they appear. Colour by role: yellow is Kairos and what it is, blue takes
 * episodes in, green is the graph and its facts, purple finds them, pink is each way to talk to Kairos, grey is outside it.
 */
const PARTS: Part[] = [
  { id: 'kairos', name: 'Kairos', tone: 'yellow' },
  { id: 'open-source', name: 'Open source', tone: 'yellow' },
  { id: 'self-hosted', name: 'Self-hosted', tone: 'yellow' },
  { id: 'episodes', name: 'Episodes', tone: 'blue' },
  { id: 'graphiti', name: 'Graphiti', tone: 'blue' },
  { id: 'graph', name: 'Bi-temporal graph', tone: 'green' },
  { id: 'facts', name: 'Facts', tone: 'green' },
  { id: 'search', name: 'Search', tone: 'purple' },
  { id: 'api', name: 'HTTP API', tone: 'pink' },
  { id: 'sdk', name: 'Python SDK', tone: 'pink' },
  { id: 'mcp', name: 'MCP server', tone: 'pink' },
  { id: 'agents', name: 'AI agents', tone: 'grey' },
]

/** Where each part sits, and whether its name goes beside it or under it. */
interface Layout {
  width: number
  height: number
  at: Record<string, { x: number; y: number; side: 'right' | 'below' }>
}

/** Wide screens: the path runs left to right, Kairos's traits above and below it and the SDK branching off below. */
const ACROSS: Layout = {
  width: 1180,
  height: 270,
  at: {
    kairos: { x: 60, y: 130, side: 'below' },
    'open-source': { x: 60, y: 30, side: 'right' },
    'self-hosted': { x: 60, y: 230, side: 'right' },
    episodes: { x: 200, y: 130, side: 'below' },
    graphiti: { x: 330, y: 130, side: 'below' },
    graph: { x: 460, y: 130, side: 'below' },
    facts: { x: 590, y: 130, side: 'below' },
    search: { x: 720, y: 130, side: 'below' },
    api: { x: 850, y: 130, side: 'below' },
    sdk: { x: 1040, y: 250, side: 'right' },
    mcp: { x: 980, y: 130, side: 'below' },
    agents: { x: 1110, y: 130, side: 'below' },
  },
}

/** Narrow screens: the path runs down the page, branches in a second column. */
const DOWN: Layout = {
  width: 420,
  height: 860,
  at: {
    kairos: { x: 44, y: 44, side: 'right' },
    'open-source': { x: 236, y: 24, side: 'right' },
    'self-hosted': { x: 236, y: 92, side: 'right' },
    episodes: { x: 44, y: 176, side: 'right' },
    graphiti: { x: 44, y: 262, side: 'right' },
    graph: { x: 44, y: 348, side: 'right' },
    facts: { x: 44, y: 434, side: 'right' },
    search: { x: 44, y: 520, side: 'right' },
    api: { x: 44, y: 606, side: 'right' },
    sdk: { x: 236, y: 672, side: 'right' },
    mcp: { x: 44, y: 740, side: 'right' },
    agents: { x: 44, y: 826, side: 'right' },
  },
}

/** Each line runs from the part before it on the path. */
const LINKS: { from: string; to: string; label: string }[] = [
  { from: 'kairos', to: 'open-source', label: 'is' },
  { from: 'kairos', to: 'self-hosted', label: 'is' },
  { from: 'kairos', to: 'episodes', label: 'ingests' },
  { from: 'episodes', to: 'graphiti', label: 'extracted by' },
  { from: 'graphiti', to: 'graph', label: 'builds' },
  { from: 'graph', to: 'facts', label: 'holds' },
  { from: 'facts', to: 'search', label: 'found by' },
  { from: 'search', to: 'api', label: 'served by' },
  { from: 'api', to: 'sdk', label: 'called by' },
  { from: 'api', to: 'mcp', label: 'called by' },
  { from: 'mcp', to: 'agents', label: 'used by' },
]

const radius = (id: string) => (id === 'kairos' ? FOCUS_R : R)
/** When each part starts fading in; the focus is shown from the start. */
const fadeStart = new Map(PARTS.map((p, i) => [p.id, i * STEP]))
const shownAt = (id: string) => (id === 'kairos' ? 0 : fadeStart.get(id)! + FADE)

const ms = (n: number) => `${Math.round(n)}ms`

/** The timeline across the page on wide screens and down it on narrow ones; CSS shows the one that fits. */
export function StackGraph() {
  return (
    <>
      <Timeline layout={ACROSS} className="stack-graph is-across" />
      <Timeline layout={DOWN} className="stack-graph is-down" />
    </>
  )
}

function Timeline({ layout, className }: { layout: Layout; className: string }) {
  const placed = PARTS.map((p) => ({ ...p, ...layout.at[p.id] }))
  const byId = new Map(placed.map((p) => [p.id, p]))
  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={className}
      role="img"
      aria-label="Kairos is open source and self-hosted. Kairos ingests episodes; Graphiti extracts them into a bi-temporal graph that holds facts. Search finds those facts and is served by the HTTP API, which is called by the Python SDK and the MCP server; AI agents use the MCP server."
    >
      {LINKS.map((link) => {
        const a = byId.get(link.from)!
        const b = byId.get(link.to)!
        const len = Math.hypot(b.x - a.x, b.y - a.y)
        const ux = (b.x - a.x) / len
        const uy = (b.y - a.y) / len
        // From edge to edge; the label sits beside an upright line, above a level one, and on the side of a slanting
        // line clear of the names it passes (above one rising to its branch, just above and right of one falling to it).
        const s = { x: a.x + ux * radius(a.id), y: a.y + uy * radius(a.id) }
        const e = { x: b.x - ux * radius(b.id), y: b.y - uy * radius(b.id) }
        const down = a.x === b.x
        const falling = !down && a.y !== b.y && b.y > a.y
        const mid = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 }
        const start = Math.max(shownAt(link.from), shownAt(link.to)) + LINE_AFTER
        return (
          <g key={`${link.from}-${link.to}`}>
            <line
              className="sg-line sg-draw"
              x1={s.x}
              y1={s.y}
              x2={e.x}
              y2={e.y}
              pathLength={1}
              style={{ animationDelay: ms(start), animationDuration: ms(LINE_DRAW) } as CSSProperties}
            />
            <text
              className="sg-fact sg-fade"
              x={down ? mid.x + 14 : falling ? mid.x + 10 : mid.x}
              y={down ? mid.y + 4 : falling ? mid.y - 4 : mid.y - 8}
              textAnchor={down || falling ? 'start' : 'middle'}
              style={{ animationDelay: ms(start + LINE_DRAW / 2) }}
            >
              {link.label}
            </text>
          </g>
        )
      })}
      {placed.map((part) => {
        const focus = part.id === 'kairos'
        return (
          <g
            key={part.id}
            className={focus ? `t-${part.tone}` : `t-${part.tone} sg-fade`}
            style={{ animationDelay: ms(fadeStart.get(part.id)!) }}
          >
            <circle cx={part.x} cy={part.y} r={radius(part.id)} className="sg-node" />
            {focus ? (
              <text x={part.x} y={part.y + 4.5} textAnchor="middle" className="sg-name is-focus">
                {part.name}
              </text>
            ) : (
              <text
                x={part.side === 'right' ? part.x + R + 12 : part.x}
                y={part.side === 'right' ? part.y + 4.5 : part.y + R + 20}
                textAnchor={part.side === 'right' ? 'start' : 'middle'}
                className="sg-name is-beside"
              >
                {part.name}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
