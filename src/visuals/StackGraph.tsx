/**
 * The landing page's map of how Kairos works, laid out as a timeline as on the team's write-up site: what Kairos is,
 * then the path a memory takes down the page, from the episodes it ingests, through Graphiti and the bi-temporal
 * graph's facts, to search, the HTTP API, and the MCP server and Python SDK that AI agents use. It opens with the
 * dashboard graph explorer's reveal (dashboard/src/features/graphs/reveal.ts): the focus shows at once, the other
 * parts fade in one after another, and each line draws from the part before once both its ends are shown, its label
 * fading in as the line reaches it. It plays once, when the page opens.
 */
import { useEffect, useRef, type CSSProperties } from 'react'

import type { Tone } from './scenes'

/** A new part starts fading in this often (ms). */
const STEP = 300
/** How long one part takes to fade in (ms). */
const FADE = 300
/** A line starts this long after both its ends are shown (ms). */
const LINE_AFTER = 150
/** How long one line takes to draw (ms). */
const LINE_DRAW = 500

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

/** The size of the drawing and its nodes, where each part sits, and where its name goes. */
interface Layout {
  width: number
  height: number
  focusR: number
  r: number
  /** From a node's edge to the baseline of a name under it. */
  nameGap: number
  at: Record<string, { x: number; y: number; side: 'right' | 'below' | 'above' }>
}

/** Wide screens: the path runs left to right, Kairos's traits and the SDK branching off below it. */
const ACROSS: Layout = {
  width: 1180,
  height: 210,
  focusR: 34,
  r: 16,
  nameGap: 20,
  at: {
    kairos: { x: 60, y: 50, side: 'below' },
    'open-source': { x: 60, y: 150, side: 'right' },
    'self-hosted': { x: 240, y: 180, side: 'right' },
    episodes: { x: 200, y: 50, side: 'below' },
    graphiti: { x: 330, y: 50, side: 'below' },
    graph: { x: 460, y: 50, side: 'below' },
    facts: { x: 590, y: 50, side: 'below' },
    search: { x: 720, y: 50, side: 'below' },
    api: { x: 850, y: 50, side: 'below' },
    sdk: { x: 1040, y: 170, side: 'right' },
    mcp: { x: 980, y: 50, side: 'below' },
    agents: { x: 1110, y: 50, side: 'below' },
  },
}

/** Narrow screens: the path winds down in short rows, so it fits a phone's screen with the rest of the page. */
const DOWN: Layout = {
  width: 360,
  height: 214,
  focusR: 23,
  r: 11,
  nameGap: 12,
  at: {
    'open-source': { x: 40, y: 24, side: 'below' },
    kairos: { x: 134, y: 24, side: 'below' },
    'self-hosted': { x: 228, y: 24, side: 'below' },
    episodes: { x: 40, y: 92, side: 'below' },
    graphiti: { x: 134, y: 92, side: 'below' },
    graph: { x: 228, y: 92, side: 'below' },
    facts: { x: 320, y: 92, side: 'above' },
    search: { x: 320, y: 160, side: 'below' },
    api: { x: 228, y: 160, side: 'above' },
    sdk: { x: 228, y: 202, side: 'right' },
    mcp: { x: 134, y: 160, side: 'below' },
    agents: { x: 40, y: 160, side: 'below' },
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

/** The routes a glowing ball takes out of Kairos: one ball, splitting where the lines do. */
const ROUTES = [
  ['kairos', 'open-source'],
  ['kairos', 'self-hosted'],
  ['kairos', 'episodes', 'graphiti', 'graph', 'facts', 'search', 'api', 'sdk'],
  ['kairos', 'episodes', 'graphiti', 'graph', 'facts', 'search', 'api', 'mcp', 'agents'],
]
/** How fast the balls travel (viewBox units a second), and how long they rest at the ends before setting off again. */
const BALL_SPEED = 150
const BALL_REST = 0.8

/** When each part starts fading in; the focus is shown from the start. */
const fadeStart = new Map(PARTS.map((p, i) => [p.id, i * STEP]))
const shownAt = (id: string) => (id === 'kairos' ? 0 : fadeStart.get(id)! + FADE)

const ms = (n: number) => `${Math.round(n)}ms`

/** The timeline across the page on wide screens and winding down it on narrow ones; CSS shows the one that fits. */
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
  const { r: R, nameGap } = layout
  const radius = (id: string) => (id === 'kairos' ? layout.focusR : R)
  // The balls wait until the pointer first comes over the graph (or a tap, on touch screens), then make one run, like
  // every other animation on the site.
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => svg.current?.pauseAnimations(), [])
  const play = () => svg.current?.unpauseAnimations()
  // Every ball takes the same time round, so they set off together; each runs at one speed and waits at its end.
  const routes = ROUTES.map((ids) => {
    const points = ids.map((id) => byId.get(id)!)
    const length = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0)
    // The path is relative to Kairos, where the ball sits (out of sight) until its run starts.
    const [from] = points
    const path = 'M' + points.map((p) => `${p.x - from.x},${p.y - from.y}`).join(' L')
    return { key: ids.join('-'), from, path, travel: length / BALL_SPEED }
  })
  const round = Math.max(...routes.map((r) => r.travel)) + BALL_REST
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      preserveAspectRatio="xMidYMin meet"
      className={className}
      onPointerEnter={play}
      onPointerDown={play}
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
        // line clear of the names it passes (above one rising to its branch, just above one falling to it, on its outer side).
        const s = { x: a.x + ux * radius(a.id), y: a.y + uy * radius(a.id) }
        const e = { x: b.x - ux * radius(b.id), y: b.y - uy * radius(b.id) }
        const down = a.x === b.x
        const falling = !down && a.y !== b.y && b.y > a.y
        const leftward = falling && b.x < a.x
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
              x={down ? mid.x + 14 : falling ? mid.x + (leftward ? -10 : 10) : mid.x}
              y={down ? mid.y + 4 : falling ? mid.y - 4 : mid.y - 8}
              textAnchor={leftward ? 'end' : down || falling ? 'start' : 'middle'}
              style={{ animationDelay: ms(start + LINE_DRAW / 2) }}
            >
              {link.label}
            </text>
          </g>
        )
      })}
      {/* Under the nodes, so a ball passes behind each one and rests out of sight inside the last. */}
      {routes.map((route) => (
        <circle key={route.key} cx={route.from.x} cy={route.from.y} r={5} className="sg-ball">
          <animateMotion
            path={route.path}
            dur={`${round}s`}
            repeatCount="1"
            fill="freeze"
            calcMode="linear"
            keyPoints="0;1;1"
            keyTimes={`0;${(route.travel / round).toFixed(4)};1`}
          />
        </circle>
      ))}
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
                y={part.side === 'right' ? part.y + 4.5 : part.side === 'above' ? part.y - R - 6 : part.y + R + nameGap}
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
