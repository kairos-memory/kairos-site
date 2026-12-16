/**
 * The landing page's map of how Kairos works, as on the team's write-up site: what Kairos is, then the path a memory
 * takes, from the episodes it ingests, through Graphiti and the bi-temporal graph's facts, to search, the HTTP API, and
 * the MCP server and Python SDK that AI agents use. It opens with the dashboard graph explorer's reveal (dashboard/src/features/graphs/reveal.ts): the focus
 * shows at once, the other parts fade in one after another, and each line draws outward from the focus once both its
 * ends are shown, its label fading in as the line reaches it. It plays once, when the page opens.
 */
import type { CSSProperties } from 'react'

import type { Tone } from './scenes'

/** A new part starts fading in this often (ms). */
const STEP = 300
/** How long one part takes to fade in (ms). */
const FADE = 300
/** A line starts this long after both its ends are shown (ms). */
const LINE_AFTER = 150
/** How long one line takes to draw, label included (ms). */
const LINE_DRAW = 500

interface Part {
  id: string
  /** The name, one line per entry. */
  label: string[]
  r: number
  tone: Tone
}

/**
 * The focus first, then the parts in the order they appear. Colour by role: yellow is Kairos and what it is, blue takes
 * episodes in, green is the graph and its facts, purple finds them, pink is each way to talk to Kairos, grey is outside it.
 */
const PARTS: Part[] = [
  { id: 'kairos', label: ['Kairos'], r: 40, tone: 'yellow' },
  { id: 'open-source', label: ['Open', 'source'], r: 36, tone: 'yellow' },
  { id: 'self-hosted', label: ['Self-', 'hosted'], r: 36, tone: 'yellow' },
  { id: 'episodes', label: ['Episodes'], r: 36, tone: 'blue' },
  { id: 'graphiti', label: ['Graphiti'], r: 36, tone: 'blue' },
  { id: 'graph', label: ['Bi-temporal', 'graph'], r: 40, tone: 'green' },
  { id: 'facts', label: ['Facts'], r: 36, tone: 'green' },
  { id: 'search', label: ['Search'], r: 36, tone: 'purple' },
  { id: 'api', label: ['HTTP API'], r: 36, tone: 'pink' },
  { id: 'mcp', label: ['MCP', 'server'], r: 36, tone: 'pink' },
  { id: 'sdk', label: ['Python', 'SDK'], r: 36, tone: 'pink' },
  { id: 'agents', label: ['AI', 'agents'], r: 36, tone: 'grey' },
]

interface Layout {
  width: number
  height: number
  /** Each part's column and row. */
  at: Record<string, [number, number]>
  col: (n: number) => number
  row: (n: number) => number
}

/** Wide screens: the path runs left to right along the middle row, Kairos's traits above and below it. */
const WIDE: Layout = {
  width: 1350,
  height: 370,
  col: (n) => 55 + n * 155,
  row: (n) => 55 + n * 130,
  at: {
    kairos: [0, 1],
    'open-source': [0, 0],
    'self-hosted': [0, 2],
    episodes: [1, 1],
    graphiti: [2, 1],
    graph: [3, 1],
    facts: [4, 1],
    search: [5, 1],
    api: [6, 1],
    mcp: [7, 1],
    sdk: [7, 2],
    agents: [8, 1],
  },
}

/** Narrow screens: three rows of four; the path runs right along the middle row, up, right along the top, then back. */
const GRID: Layout = {
  width: 570,
  height: 440,
  col: (n) => 60 + n * 150,
  row: (n) => 70 + n * 150,
  at: {
    kairos: [0, 1],
    'open-source': [0, 0],
    'self-hosted': [0, 2],
    episodes: [1, 1],
    graphiti: [1, 0],
    graph: [2, 0],
    facts: [3, 0],
    search: [3, 1],
    api: [2, 1],
    mcp: [2, 2],
    sdk: [1, 2],
    agents: [3, 2],
  },
}

/** Each line runs from the end met first along the path. */
const LINKS: { from: string; to: string; label: string }[] = [
  { from: 'kairos', to: 'open-source', label: 'is' },
  { from: 'kairos', to: 'self-hosted', label: 'is' },
  { from: 'kairos', to: 'episodes', label: 'ingests' },
  { from: 'episodes', to: 'graphiti', label: 'extracted by' },
  { from: 'graphiti', to: 'graph', label: 'builds' },
  { from: 'graph', to: 'facts', label: 'holds' },
  { from: 'facts', to: 'search', label: 'found by' },
  { from: 'search', to: 'api', label: 'served by' },
  { from: 'api', to: 'mcp', label: 'called by' },
  { from: 'api', to: 'sdk', label: 'called by' },
  { from: 'mcp', to: 'agents', label: 'used by' },
]

/** When each part starts fading in; the focus is shown from the start. */
const fadeStart = new Map(PARTS.map((p, i) => [p.id, i * STEP]))
const shownAt = (id: string) => (id === 'kairos' ? 0 : fadeStart.get(id)! + FADE)

/** Width of a line's label at 10px mono, with room on both sides. */
const labelWidth = (text: string) => text.length * 6.2 + 10

const ms = (n: number) => `${Math.round(n)}ms`

/** The graph laid out left to right on wide screens and as a grid on narrow ones; CSS shows the one that fits. */
export function StackGraph() {
  return (
    <>
      <Flow layout={WIDE} className="stack-graph is-wide" />
      <Flow layout={GRID} className="stack-graph is-grid" />
    </>
  )
}

function Flow({ layout, className }: { layout: Layout; className: string }) {
  const placed = PARTS.map((p) => ({ ...p, x: layout.col(layout.at[p.id][0]), y: layout.row(layout.at[p.id][1]) }))
  const byId = new Map(placed.map((p) => [p.id, p]))
  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={className}
      role="img"
      aria-label="Kairos is open source and self-hosted. Kairos ingests episodes; Graphiti extracts them into a bi-temporal graph that holds facts. Search finds those facts and is served by the HTTP API, which is called by the MCP server and the Python SDK; AI agents use the MCP server."
    >
      {LINKS.map((link) => {
        const a = byId.get(link.from)!
        const b = byId.get(link.to)!
        const len = Math.hypot(b.x - a.x, b.y - a.y)
        const ux = (b.x - a.x) / len
        const uy = (b.y - a.y) / len
        // The gap the label needs along the line: its width on a level line, its height on an upright one.
        const w = Math.abs(ux) * labelWidth(link.label) + Math.abs(uy) * 16
        // The line from edge to edge, broken around its label in the middle.
        const total = len - a.r - b.r
        const inner = (total - w) / 2
        const p = (d: number) => ({ x: a.x + ux * (a.r + d), y: a.y + uy * (a.r + d) })
        const [s, i1, o1, e] = [p(0), p(inner), p(inner + w), p(total)]
        const mid = p(inner + w / 2)
        const start = Math.max(shownAt(link.from), shownAt(link.to)) + LINE_AFTER
        const perPx = LINE_DRAW / total
        const draw = (delay: number, duration: number) =>
          ({ animationDelay: ms(delay), animationDuration: ms(duration) }) as CSSProperties
        return (
          <g key={`${link.from}-${link.to}`}>
            <line
              className="sg-line sg-draw"
              x1={s.x}
              y1={s.y}
              x2={i1.x}
              y2={i1.y}
              pathLength={1}
              style={draw(start, inner * perPx)}
            />
            <text
              className="sg-fact sg-fade"
              x={mid.x}
              y={mid.y + 3.5}
              textAnchor="middle"
              style={{ animationDelay: ms(start + inner * perPx) }}
            >
              {link.label}
            </text>
            <line
              className="sg-line sg-draw"
              x1={o1.x}
              y1={o1.y}
              x2={e.x}
              y2={e.y}
              pathLength={1}
              style={draw(start + (inner + w) * perPx, inner * perPx)}
            />
          </g>
        )
      })}
      {placed.map((part) => (
        <g
          key={part.id}
          className={part.id === 'kairos' ? `t-${part.tone}` : `t-${part.tone} sg-fade`}
          style={{ animationDelay: ms(fadeStart.get(part.id)!) }}
        >
          <circle cx={part.x} cy={part.y} r={part.r} className="sg-node" />
          <text
            x={part.x}
            y={part.y + 4 - (part.label.length - 1) * 6.5}
            textAnchor="middle"
            className={part.id === 'kairos' ? 'sg-name is-focus' : 'sg-name'}
          >
            {part.label.map((line, i) => (
              <tspan key={line} x={part.x} dy={i === 0 ? 0 : 13}>
                {line}
              </tspan>
            ))}
          </text>
        </g>
      ))}
    </svg>
  )
}
