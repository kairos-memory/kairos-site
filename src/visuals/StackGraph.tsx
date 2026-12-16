/**
 * The landing page's map of Kairos: the Kairos API in the middle, the parts it runs with around it, and Neo4j behind
 * Graphiti. It opens with the dashboard graph explorer's reveal (dashboard/src/features/graphs/reveal.ts): the focus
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
  label: string
  x: number
  y: number
  r: number
  tone: Tone
}

const CX = 200
const CY = 200
const RING = 165
const ring = (deg: number) => ({ x: CX + RING * Math.cos((deg * Math.PI) / 180), y: CY + RING * Math.sin((deg * Math.PI) / 180) })

/** The focus first, then the parts in the order they appear. */
const PARTS: Part[] = [
  { id: 'kairos', label: 'Kairos API', x: CX, y: CY, r: 44, tone: 'yellow' },
  { id: 'graphiti', label: 'Graphiti', ...ring(0), r: 36, tone: 'green' },
  { id: 'postgres', label: 'Postgres', ...ring(-72), r: 36, tone: 'blue' },
  { id: 'mcp', label: 'MCP', ...ring(-144), r: 36, tone: 'purple' },
  { id: 'dashboard', label: 'Dashboard', ...ring(144), r: 36, tone: 'pink' },
  { id: 'docker', label: 'Docker', ...ring(72), r: 36, tone: 'grey' },
  { id: 'neo4j', label: 'Neo4j', x: CX + RING * 2 + 5, y: CY, r: 36, tone: 'green' },
]

/** Each line runs from the end nearer the focus. */
const LINKS: { from: string; to: string; label: string }[] = [
  { from: 'kairos', to: 'graphiti', label: 'builds on' },
  { from: 'kairos', to: 'postgres', label: 'records in' },
  { from: 'kairos', to: 'mcp', label: 'serves' },
  { from: 'kairos', to: 'dashboard', label: 'serves' },
  { from: 'kairos', to: 'docker', label: 'runs in' },
  { from: 'graphiti', to: 'neo4j', label: 'graph in' },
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
    <svg viewBox="0 0 585 400" className="stack-graph" role="img" aria-label="Kairos and the parts it runs with">
      {LINKS.map((link) => {
        const a = byId.get(link.from)!
        const b = byId.get(link.to)!
        const len = Math.hypot(b.x - a.x, b.y - a.y)
        const ux = (b.x - a.x) / len
        const uy = (b.y - a.y) / len
        const w = labelWidth(link.label)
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
          <text x={part.x} y={part.y + 4} textAnchor="middle" className={part.id === 'kairos' ? 'sg-name is-focus' : 'sg-name'}>
            {part.label}
          </text>
        </g>
      ))}
    </svg>
  )
}
