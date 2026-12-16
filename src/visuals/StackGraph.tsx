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
  x: number
  y: number
  r: number
  tone: Tone
}

/** Three rows of four, 150 apart: the path runs right along the middle row, up, right along the top, then back. */
const col = (n: number) => 60 + n * 150
const row = (n: number) => 70 + n * 150

/** The focus first, then the parts in the order they appear. */
const PARTS: Part[] = [
  { id: 'kairos', label: ['Kairos'], x: col(0), y: row(1), r: 40, tone: 'yellow' },
  { id: 'open-source', label: ['Open', 'source'], x: col(0), y: row(0), r: 36, tone: 'grey' },
  { id: 'self-hosted', label: ['Self-', 'hosted'], x: col(0), y: row(2), r: 36, tone: 'grey' },
  { id: 'episodes', label: ['Episodes'], x: col(1), y: row(1), r: 36, tone: 'blue' },
  { id: 'graphiti', label: ['Graphiti'], x: col(1), y: row(0), r: 36, tone: 'green' },
  { id: 'graph', label: ['Bi-temporal', 'graph'], x: col(2), y: row(0), r: 40, tone: 'green' },
  { id: 'facts', label: ['Facts'], x: col(3), y: row(0), r: 36, tone: 'green' },
  { id: 'search', label: ['Search'], x: col(3), y: row(1), r: 36, tone: 'purple' },
  { id: 'api', label: ['HTTP API'], x: col(2), y: row(1), r: 36, tone: 'yellow' },
  { id: 'mcp', label: ['MCP', 'server'], x: col(2), y: row(2), r: 36, tone: 'pink' },
  { id: 'sdk', label: ['Python', 'SDK'], x: col(1), y: row(2), r: 36, tone: 'pink' },
  { id: 'agents', label: ['AI', 'agents'], x: col(3), y: row(2), r: 36, tone: 'blue' },
]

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

const byId = new Map(PARTS.map((p) => [p.id, p]))
/** When each part starts fading in; the focus is shown from the start. */
const fadeStart = new Map(PARTS.map((p, i) => [p.id, i * STEP]))
const shownAt = (id: string) => (id === 'kairos' ? 0 : fadeStart.get(id)! + FADE)

/** Width of a line's label at 10px mono, with room on both sides. */
const labelWidth = (text: string) => text.length * 6.2 + 10

const ms = (n: number) => `${Math.round(n)}ms`

export function StackGraph() {
  return (
    <svg
      viewBox="0 0 570 440"
      className="stack-graph"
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
      {PARTS.map((part) => (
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
