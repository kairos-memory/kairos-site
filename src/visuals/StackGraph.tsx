/**
 * The landing page's map of how Kairos works, laid out as a timeline as on the team's write-up site: what Kairos is,
 * then the path a memory takes down the page, from the episodes it ingests, through Graphiti and the bi-temporal
 * graph's facts, to search, the HTTP API, and the MCP server and Python SDK that AI agents use. It opens with the
 * dashboard graph explorer's reveal (dashboard/src/features/graphs/reveal.ts): the focus shows at once, the other
 * parts fade in one after another, and each line draws from the part before once both its ends are shown, its label
 * fading in as the line reaches it. It plays once, when the page opens.
 */
import { useEffect, useId, useState } from 'react'

import { GITHUB_URL } from '../content/pages'

/** Overlap the dashboard fades so the full path is readable within two seconds. */
const STEP = 90
/** How long one part takes to fade in (ms). */
const FADE = 300
/** Match the dashboard explorer’s hover trace before highlighting the neighborhood. */
const HOVER_WAIT = 2000
const HEXAGON = '0,-1.155 1,-0.577 1,0.577 0,1.155 -1,0.577 -1,-0.577'
/** A line starts this long after both its ends are shown (ms). */
const LINE_AFTER = 150
/** How long one line takes to draw (ms). */
const LINE_DRAW = 500

/** The focus first, then the other nodes in reveal order. */
const PARTS = [
  { id: 'kairos', name: 'Kairos', href: '#/case-study/introduction' },
  { id: 'open-source', name: 'Open source', href: GITHUB_URL },
  { id: 'self-hosted', name: 'Self-hosted', href: '#/guides/self-host' },
  { id: 'episodes', name: 'Episodes', href: '#/api/episodes' },
  { id: 'graphiti', name: 'Graphiti', href: '#/case-study/introducing-kairos/4-2-system-architecture' },
  { id: 'graph', name: 'Bi-temporal graph', href: '#/case-study/designing-a-memory-system/2-5-adding-explicit-structure-temporal-knowledge-graphs' },
  { id: 'facts', name: 'Facts', href: '#/case-study/introducing-kairos/4-1-terminology' },
  { id: 'search', name: 'Search', href: '#/api/search' },
  { id: 'api', name: 'HTTP API', href: '#/api/overview' },
  { id: 'sdk', name: 'Python SDK', href: '#/sdk/client' },
  { id: 'mcp', name: 'MCP server', href: '#/mcp/connect' },
  { id: 'agents', name: 'AI agents', href: '#/walkthrough/interact' },
]

interface Layout {
  width: number
  height: number
  focusR: number
  r: number
  labelSize: number
  at: Record<string, { x: number; y: number }>
}

const ACROSS: Layout = {
  width: 1510,
  height: 366,
  focusR: 60,
  r: 50,
  labelSize: 14,
  at: {
    kairos: { x: 164, y: 183 },
    'open-source': { x: 52, y: 54 },
    'self-hosted': { x: 52, y: 312 },
    episodes: { x: 350, y: 112 },
    graphiti: { x: 550, y: 240 },
    graph: { x: 710, y: 118 },
    facts: { x: 860, y: 238 },
    search: { x: 1015, y: 108 },
    api: { x: 1170, y: 240 },
    sdk: { x: 1360, y: 312 },
    mcp: { x: 1300, y: 68 },
    agents: { x: 1455, y: 186 },
  },
}

const DOWN: Layout = {
  width: 380,
  height: 772,
  focusR: 48,
  r: 41,
  labelSize: 12,
  at: {
    kairos: { x: 190, y: 50 },
    'open-source': { x: 44, y: 50 },
    'self-hosted': { x: 336, y: 50 },
    episodes: { x: 48, y: 178 },
    graphiti: { x: 332, y: 178 },
    graph: { x: 190, y: 289 },
    facts: { x: 48, y: 390 },
    search: { x: 332, y: 390 },
    api: { x: 190, y: 508 },
    sdk: { x: 332, y: 626 },
    mcp: { x: 48, y: 626 },
    agents: { x: 190, y: 728 },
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
  const glow = useId()
  const [active, setActive] = useState<string | null>(null)
  const [held, setHeld] = useState<string | null>(null)
  useEffect(() => {
    const timer = window.setTimeout(() => setHeld(active), active ? HOVER_WAIT : 200)
    return () => window.clearTimeout(timer)
  }, [active])
  const bright = new Set([held])
  for (const { from, to } of LINKS) {
    if (from === held) bright.add(to)
    if (to === held) bright.add(from)
  }
  const placed = PARTS.map((p) => ({ ...p, ...layout.at[p.id] }))
  const byId = new Map(placed.map((p) => [p.id, p]))
  const { labelSize } = layout
  // Give the long first line of “Bi-temporal graph” the same inset as the shorter names.
  const radius = (id: string) => (id === 'kairos' || id === 'graph' ? layout.focusR : layout.r)
  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      preserveAspectRatio="xMidYMid meet"
      className={className}
      role="group"
      aria-label="Kairos is open source and self-hosted. Kairos ingests episodes; Graphiti extracts them into a bi-temporal graph that holds facts. Search finds those facts and is served by the HTTP API, which is called by the Python SDK and the MCP server; AI agents use the MCP server."
    >
      <defs>
        {['#20bfff', '#ffbe22'].map((color, i) => (
          <radialGradient id={`${glow}-${i}`} key={color}>
            <stop offset="45%" stopColor={color} stopOpacity="0.19" />
            <stop offset="70%" stopColor={color} stopOpacity="0.055" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      {LINKS.map((link) => {
        const a = byId.get(link.from)!
        const b = byId.get(link.to)!
        const dx = b.x - a.x
        const dy = b.y - a.y
        const length = Math.hypot(dx, dy)
        const angle = Math.atan2(dy, dx) * 180 / Math.PI
        const start = radius(a.id)
        const end = length - radius(b.id)
        const mid = (start + end) / 2
        // IBM Plex Mono advances 0.6em per character. Leave 5 units clear at each end.
        const halfGap = link.label.length * labelSize * 0.3 + 5
        const delay = Math.max(shownAt(link.from), shownAt(link.to)) + LINE_AFTER
        const tracing = active === a.id || active === b.id
        const lit = held === a.id || held === b.id
        // Trace from the active end, leaving the fact label clear.
        const piece = mid - halfGap - start
        const duration = HOVER_WAIT * piece / (end - start)
        return (
          <g opacity={held && !lit ? 0.2 : 1} key={`${link.from}-${link.to}`} transform={`translate(${a.x} ${a.y}) rotate(${angle})`}>
            <path
              className="sg-line sg-draw"
              d={`M${start} 0 H${mid - halfGap} M${mid + halfGap} 0 H${end}`}
              pathLength={1}
              style={{ animationDelay: ms(delay), animationDuration: ms(LINE_DRAW) }}
            />
            {(tracing || lit) && (
              <g
                key={tracing ? active : 'held'}
                className="sg-cue"
                transform={active === b.id ? `translate(${2 * mid} 0) scale(-1 1)` : undefined}
              >
                <path
                  d={`M${start} 0 h${piece}`}
                  pathLength={1}
                  className={lit ? undefined : 'sg-draw'}
                  style={{ animationDuration: ms(duration) }}
                />
                <path
                  d={`M${mid + halfGap} 0 H${end}`}
                  pathLength={1}
                  className={lit ? undefined : 'sg-draw'}
                  style={{ animationDuration: ms(duration), animationDelay: ms(HOVER_WAIT - duration) }}
                />
              </g>
            )}
            <text
              className="sg-fact sg-fade"
              transform={`translate(${mid} 0) rotate(${dx < 0 ? 180 : 0})`}
              textAnchor="middle"
              dy="0.35em"
              fontSize={labelSize}
              style={{ animationDelay: ms(delay + LINE_DRAW / 2) }}
            >
              {link.label}
            </text>
          </g>
        )
      })}
      {placed.map((part) => {
        const focus = part.id === 'kairos'
        const episode = part.id === 'episodes'
        const lines = part.id === 'self-hosted' ? ['Self-', 'hosted'] : part.name.split(' ')
        const r = radius(part.id)
        const tracing = active === part.id && !bright.has(part.id)
        const ring = tracing ? 'sg-ring sg-draw' : 'sg-ring'
        return (
          <a
            key={part.id}
            href={part.href}
            onPointerEnter={(event) => { if (event.pointerType !== 'touch') setActive(part.id) }}
            onPointerLeave={() => setActive(null)}
            onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setActive(part.id) }}
            onBlur={() => setActive(null)}
            target={part.href === GITHUB_URL ? '_blank' : undefined}
            rel={part.href === GITHUB_URL ? 'noreferrer' : undefined}
            aria-label={part.name}
            className={focus ? 'sg-focus' : 'sg-fade'}
            style={{ animationDelay: ms(fadeStart.get(part.id)!), opacity: held && !bright.has(part.id) ? 0.5 : 1 }}
          >
            <circle
              className="sg-halo"
              cx={part.x}
              cy={part.y}
              r={2 * r}
              fill={`url(#${glow}-${episode ? 1 : 0})`}
            />
            {episode ? (
              <polygon
                className="sg-node sg-episode"
                transform={`translate(${part.x} ${part.y}) scale(${r})`}
                points={HEXAGON}
              />
            ) : (
              <circle cx={part.x} cy={part.y} r={r} className="sg-node" />
            )}
            <g
              className="sg-cue"
              opacity={tracing || bright.has(part.id) ? 1 : 0}
              transform={`translate(${part.x} ${part.y})`}
              style={{ animationDuration: ms(HOVER_WAIT) }}
            >
              {episode ? (
                <polygon className={ring} pathLength={1} transform={`scale(${r * 1.24})`} points={HEXAGON} />
              ) : (
                <circle className={ring} pathLength={1} r={r + 5} transform="rotate(-90)" />
              )}
            </g>
            <text className="sg-name" textAnchor="middle" y={part.y}>
              {lines.map((line, i) => (
                <tspan key={line} x={part.x} dy={i ? '1.15em' : lines.length === 1 ? '0.35em' : '-0.22em'}>
                  {line}
                </tspan>
              ))}
            </text>
          </a>
        )
      })}
    </svg>
  )
}
