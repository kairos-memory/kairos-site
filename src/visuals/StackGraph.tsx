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

/** The timeline runs down this column; branches sit in the second. */
const MAIN_X = 44
const BRANCH_X = 236
const FOCUS_R = 34
const R = 16

interface Part {
  id: string
  name: string
  x: number
  y: number
  tone: Tone
}

/**
 * The focus first, then the parts in the order they appear. Colour by role: yellow is Kairos and what it is, blue takes
 * episodes in, green is the graph and its facts, purple finds them, pink is each way to talk to Kairos, grey is outside it.
 */
const PARTS: Part[] = [
  { id: 'kairos', name: 'Kairos', x: MAIN_X, y: 44, tone: 'yellow' },
  { id: 'open-source', name: 'Open source', x: BRANCH_X, y: 24, tone: 'yellow' },
  { id: 'self-hosted', name: 'Self-hosted', x: BRANCH_X, y: 92, tone: 'yellow' },
  { id: 'episodes', name: 'Episodes', x: MAIN_X, y: 176, tone: 'blue' },
  { id: 'graphiti', name: 'Graphiti', x: MAIN_X, y: 262, tone: 'blue' },
  { id: 'graph', name: 'Bi-temporal graph', x: MAIN_X, y: 348, tone: 'green' },
  { id: 'facts', name: 'Facts', x: MAIN_X, y: 434, tone: 'green' },
  { id: 'search', name: 'Search', x: MAIN_X, y: 520, tone: 'purple' },
  { id: 'api', name: 'HTTP API', x: MAIN_X, y: 606, tone: 'pink' },
  { id: 'sdk', name: 'Python SDK', x: BRANCH_X, y: 672, tone: 'pink' },
  { id: 'mcp', name: 'MCP server', x: MAIN_X, y: 740, tone: 'pink' },
  { id: 'agents', name: 'AI agents', x: MAIN_X, y: 826, tone: 'grey' },
]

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

const byId = new Map(PARTS.map((p) => [p.id, p]))
const radius = (id: string) => (id === 'kairos' ? FOCUS_R : R)
/** When each part starts fading in; the focus is shown from the start. */
const fadeStart = new Map(PARTS.map((p, i) => [p.id, i * STEP]))
const shownAt = (id: string) => (id === 'kairos' ? 0 : fadeStart.get(id)! + FADE)

const ms = (n: number) => `${Math.round(n)}ms`

export function StackGraph() {
  return (
    <svg
      viewBox="0 0 420 860"
      className="stack-graph"
      role="img"
      aria-label="Kairos is open source and self-hosted. Kairos ingests episodes; Graphiti extracts them into a bi-temporal graph that holds facts. Search finds those facts and is served by the HTTP API, which is called by the Python SDK and the MCP server; AI agents use the MCP server."
    >
      {LINKS.map((link) => {
        const a = byId.get(link.from)!
        const b = byId.get(link.to)!
        const len = Math.hypot(b.x - a.x, b.y - a.y)
        const ux = (b.x - a.x) / len
        const uy = (b.y - a.y) / len
        // From edge to edge; the label sits beside a line down the timeline, and on the side of a branch's line away
        // from the names it passes (above one rising to its branch, below one falling to it).
        const s = { x: a.x + ux * radius(a.id), y: a.y + uy * radius(a.id) }
        const e = { x: b.x - ux * radius(b.id), y: b.y - uy * radius(b.id) }
        const down = a.x === b.x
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
              x={down ? mid.x + 14 : mid.x}
              y={down ? mid.y + 4 : b.y > a.y ? mid.y + 16 : mid.y - 8}
              textAnchor={down ? 'start' : 'middle'}
              style={{ animationDelay: ms(start + LINE_DRAW / 2) }}
            >
              {link.label}
            </text>
          </g>
        )
      })}
      {PARTS.map((part) => {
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
              <text x={part.x + R + 12} y={part.y + 4.5} className="sg-name is-beside">
                {part.name}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
