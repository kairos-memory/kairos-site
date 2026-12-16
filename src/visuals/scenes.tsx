/**
 * The case study's diagrams, after the explainers on samwho.dev: soft shapes in a few pastel tones that build
 * themselves up step by step. Each scene is drawn complete; the first hover (or focus, or tap) on its figure plays the
 * build once (visuals.css). An element's start time is its --d, set with at().
 */
import type React from 'react'
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export type Tone = 'blue' | 'pink' | 'yellow' | 'green' | 'purple' | 'grey'

/** When an element starts to appear, in seconds after the hover begins. */
export const at = (seconds: number) => ({ '--d': `${seconds}s` }) as CSSProperties

/* ---------- Chat ---------- */

export type ChatLine =
  | { who: string; side: 'user' | 'ai'; text: string; at: number; ghost?: boolean }
  | { divider: string; at: number }

/**
 * A conversation, one bubble at a time, or all at once when `still`. Ghost bubbles are history sent along with the
 * request.
 */
export function ChatScene({
  lines,
  chip,
  still = false,
}: {
  lines: ChatLine[]
  chip?: { text: string; at: number }
  still?: boolean
}) {
  return (
    <div className="v-chat">
      {lines.map((line, i) =>
        'divider' in line ? (
          <p key={i} className={still ? 'v-chat-divider' : 'v-chat-divider v-fade'} style={at(line.at)}>
            {line.divider}
          </p>
        ) : (
          <div
            key={i}
            className={`v-bubble is-${line.side}${line.ghost ? ' is-ghost' : ''}${still ? '' : ' v-rise'}`}
            style={at(line.at)}
          >
            <span className="v-bubble-who">{line.who}</span>
            {line.text}
          </div>
        ),
      )}
      {chip && (
        <p className="v-chip v-pop" style={at(chip.at)}>
          {chip.text}
        </p>
      )}
    </div>
  )
}

/* ---------- Graph ---------- */

export interface GNode {
  id: string
  label: string
  x: number
  y: number
  tone: Tone
  at?: number
}

export interface GEdge {
  from: string
  to: string
  label: string
  /** Curve: how far the middle bows out from the straight line, in px. */
  bend?: number
  at?: number
  /** Time tags under the label, each with its start time. */
  stamps?: { text: string; at: number; tone?: Tone }[]
  /** When the fact is struck through as no longer true. */
  invalidAt?: number
}

function nodeWidth(label: string) {
  return label.length * 8.4 + 30
}

/**
 * Entities as rounded boxes and facts as labelled curves between them; steps list the episodes, each typed in at its
 * time. `stillNodes` draws the entities from the start.
 */
export function GraphScene({
  nodes,
  edges,
  steps = [],
  stillNodes = false,
  height = 280,
  viewBox = `0 0 640 ${height}`,
  stampOffset = 26,
}: {
  nodes: GNode[]
  edges: GEdge[]
  steps?: { text: string; at: number }[]
  stillNodes?: boolean
  height?: number
  /** To crop the drawing to its middle, where it is shown small. */
  viewBox?: string
  /** How far below an edge's label its first time tag sits. */
  stampOffset?: number
}) {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  return (
    <svg viewBox={viewBox} className="v-svg" role="img">
      {steps.map((s, i) => (
        <Typed key={s.text} text={s.text} start={s.at} x={20} y={28 + i * 20} className="v-label v-step" />
      ))}
      {edges.map((e, i) => {
        const a = byId.get(e.from)!
        const b = byId.get(e.to)!
        const mx = (a.x + b.x) / 2
        const my = (a.y + b.y) / 2
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
        const bend = e.bend ?? 0
        const cx = mx + (-(b.y - a.y) / len) * bend
        const cy = my + ((b.x - a.x) / len) * bend
        const lx = (a.x + 2 * cx + b.x) / 4
        const ly = (a.y + 2 * cy + b.y) / 4
        const start = e.at ?? 0.8 + i * 0.5
        const labelWidth = e.label.length * 7 + 16
        return (
          <g key={i}>
            <path
              d={`M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`}
              pathLength={1}
              className={`v-edge v-draw${e.invalidAt !== undefined ? ' is-invalid' : ''}`}
              style={at(start)}
            />
            <g className="v-fade" style={at(start + 0.35)}>
              <rect x={lx - labelWidth / 2} y={ly - 11} width={labelWidth} height={20} rx={4} className="v-edge-tag" />
              <text x={lx} y={ly + 4} textAnchor="middle" className="v-label">
                {e.label} →
              </text>
            </g>
            {e.invalidAt !== undefined && (
              <line
                x1={lx - labelWidth / 2 - 4}
                x2={lx + labelWidth / 2 + 4}
                y1={ly - 1}
                y2={ly - 1}
                pathLength={1}
                className="v-strike v-draw"
                style={at(e.invalidAt)}
              />
            )}
            {e.stamps?.map((s, k) => (
              <text
                key={s.text}
                x={lx}
                y={ly + stampOffset + k * 15}
                textAnchor="middle"
                className={`v-label v-stamp t-${s.tone ?? 'grey'} v-fade`}
                style={at(s.at)}
              >
                {s.text}
              </text>
            ))}
          </g>
        )
      })}
      {nodes.map((n, i) => {
        const w = nodeWidth(n.label)
        return (
          <g key={n.id} className={stillNodes ? `t-${n.tone}` : `v-pop t-${n.tone}`} style={at(n.at ?? i * 0.25)}>
            <rect x={n.x - w / 2} y={n.y - 18} width={w} height={36} rx={18} className="v-shape" />
            <text x={n.x} y={n.y + 5} textAnchor="middle" className="v-text">
              {n.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- Typed text ---------- */

/** Seconds between typed characters. */
const TYPE_STEP = 0.045

/** When text typed from `start` is fully shown. */
export const typedEnd = (text: string, start: number) => start + text.length * TYPE_STEP

/** True once the figure has started playing (VisualFigure provides it). */
export const PlayingContext = createContext(false)

/**
 * Text that appears one character at a time from `start`, as if typed. The text is drawn whole until the figure plays;
 * while it types, the untyped rest stays in place but invisible, so centred text does not shift.
 */
function Typed({ text, start, ...props }: { text: string; start: number } & React.SVGProps<SVGTextElement>) {
  const playing = useContext(PlayingContext)
  const [shown, setShown] = useState(text.length)
  useEffect(() => {
    if (!playing || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let typed = 0
    let ticker: ReturnType<typeof setInterval> | undefined
    setShown(0)
    const begin = setTimeout(() => {
      const type = () => {
        typed += 1
        setShown(typed)
        if (typed >= text.length) clearInterval(ticker)
      }
      type()
      ticker = setInterval(type, TYPE_STEP * 1000)
    }, start * 1000)
    return () => {
      clearTimeout(begin)
      clearInterval(ticker)
    }
  }, [playing, text, start])
  return (
    <text {...props}>
      {text.slice(0, shown)}
      <tspan className="v-type-rest">{text.slice(shown)}</tspan>
    </text>
  )
}

/* ---------- Vector space ---------- */

export interface VPoint {
  x: number
  y: number
  tone: Tone
  label?: string
  /** A smaller line under the label, such as a date. */
  sub?: string
  subTone?: Tone
}

/** Spread n points around (cx, cy) the same way every time. */
export function cluster(cx: number, cy: number, n: number, tone: Tone, spread = 34): VPoint[] {
  return Array.from({ length: n }, (_, i) => {
    const angle = i * 2.399
    const r = spread * Math.sqrt((i + 0.5) / n)
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r * 0.8, tone }
  })
}

/** Faint 3D axes, so the plane reads as an embedding space. */
function Axes() {
  return (
    <g className="v-axes">
      <line x1={50} y1={250} x2={400} y2={250} />
      <line x1={50} y1={250} x2={50} y2={30} />
      <line x1={50} y1={250} x2={150} y2={180} />
    </g>
  )
}

/**
 * Stored vectors as dots, always drawn. The query is typed in, then lines draw from it to the nearest dots in rank
 * order, above the dots; a labelled dot's label shows once its line reaches it. The answer, if any, closes the scene
 * at the top right.
 */
export function VectorScene({
  points,
  query,
  hits,
  answer,
  labelSide = 'right',
  rankOnDot = false,
}: {
  points: VPoint[]
  query: { x: number; y: number; label: string }
  hits: number[]
  answer?: { text: string; tone: Tone }
  /** Labels left of their dots keep the query's lines (drawn to the right) clear of them. */
  labelSide?: 'left' | 'right'
  /** Number each hit on its dot, as its line reaches it, instead of in a circle on the line. */
  rankOnDot?: boolean
}) {
  const lx = (x: number) => (labelSide === 'right' ? x + 14 : x - 14)
  const anchor = labelSide === 'right' ? 'start' : 'end'
  const queryAt = 0.2
  const hitAt = (rank: number) => typedEnd(query.label, queryAt + 0.1) + 0.3 + rank * 0.5
  /** A hit's label shows as its line (0.6s) reaches the dot. */
  const reached = (i: number) => (hits.includes(i) ? hitAt(hits.indexOf(i)) + 0.6 : undefined)
  // Drawn below the query's lines, or above them when the numbers sit on the dots.
  const dots = (
    <>
      {points.map((p, i) => {
          const shownAt = reached(i)
          const fade = shownAt === undefined ? '' : ' v-fade'
          return (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={rankOnDot && shownAt !== undefined ? 10 : p.label ? 8 : 6} className={`v-dot t-${p.tone}`} />
              {p.label && (
                <text x={lx(p.x)} y={p.y + 4} textAnchor={anchor} className={`v-text v-small${fade}`} style={at(shownAt ?? 0)}>
                  {p.label}
                </text>
              )}
              {p.sub && (
                <text
                  x={lx(p.x)}
                  y={p.y + 19}
                  textAnchor={anchor}
                  className={`v-label t-${p.subTone ?? 'grey'} v-stamp${fade}`}
                  style={at(shownAt ?? 0)}
                >
                  {p.sub}
                </text>
              )}
            </g>
          )
        })}
    </>
  )
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      <Axes />
      {!rankOnDot && dots}
      {hits.map((p, rank) => {
        // Each rank sits further along its line than the one before, so neighbouring hits' numbers stay apart.
        const f = 0.45 + rank * 0.15
        const rx = query.x + (points[p].x - query.x) * f
        const ry = query.y + (points[p].y - query.y) * f
        return (
          <g key={p}>
            <line x1={query.x} y1={query.y} x2={points[p].x} y2={points[p].y} pathLength={1} className="v-link v-draw" style={at(hitAt(rank))} />
            {!rankOnDot && (
              <g className="v-pop" style={at(hitAt(rank) + 0.25)}>
                <circle cx={rx} cy={ry} r={9} className="v-rank" />
                <text x={rx} y={ry + 4} textAnchor="middle" className="v-label v-rank-text">
                  {rank + 1}
                </text>
              </g>
            )}
          </g>
        )
      })}
      {rankOnDot && dots}
      {rankOnDot &&
        hits.map((p, rank) => (
          <text
            key={p}
            x={points[p].x}
            y={points[p].y + 3.5}
            textAnchor="middle"
            className="v-label v-rank-text v-pop"
            style={at(hitAt(rank) + 0.6)}
          >
            {rank + 1}
          </text>
        ))}
      <circle cx={query.x} cy={query.y} r={10} className="v-pulse" style={at(queryAt)} />
      <g className="v-pop" style={at(queryAt)}>
        <rect x={query.x - 7} y={query.y - 7} width={14} height={14} rx={3} className="v-query" />
      </g>
      <Typed
        text={query.label}
        start={queryAt + 0.1}
        x={query.x}
        y={query.y + 30}
        textAnchor="middle"
        className="v-text v-small v-query-text"
      />
      {answer && (
        <g className={`v-rise t-${answer.tone}`} style={at(hitAt(hits.length) + 0.4)}>
          <rect x={430} y={14} width={196} height={36} rx={8} className="v-shape" />
          <text x={528} y={37} textAnchor="middle" className="v-text v-small">
            {answer.text}
          </text>
        </g>
      )}
    </svg>
  )
}

/**
 * The two ways vector search alone goes wrong, side by side. The facts are always drawn. Left first: the question is
 * typed and lines reach two equally similar facts. Two seconds in, the right side: the question is typed, the
 * similar fact is found, and the line to the linked fact flashes up and goes as "never retrieved" blinks.
 */
export function FailureScene() {
  const leftQ = '“Where does Ivy work?”'
  const rightQ = '“Where does Ivy’s manager live?”'
  const leftLines = typedEnd(leftQ, 0.15) + 0.1
  const right = 2
  const rightLines = typedEnd(rightQ, right + 0.15) + 0.1
  const missedAt = rightLines + 0.5
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      <line x1={320} y1={20} x2={320} y2={260} className="v-rule" />
      <text x={20} y={30} className="v-label v-heading">
        TEMPORAL BLINDNESS
      </text>
      <text x={340} y={30} className="v-label v-heading">
        RELATIONAL BLINDNESS
      </text>

      {/* Left: two equally similar facts; nothing says which is current. */}
      {[
        { x: 85, y: 85, text: 'Ivy works at Google' },
        { x: 235, y: 85, text: 'Ivy works at Shopify' },
      ].map((p, i) => (
        <g key={p.text}>
          <line x1={160} y1={190} x2={p.x} y2={p.y} pathLength={1} className="v-link v-draw" style={at(leftLines + i * 0.2)} />
          <circle cx={p.x} cy={p.y} r={8} className="v-dot t-blue" />
          <text x={p.x} y={p.y - 16} textAnchor="middle" className="v-text v-small">
            {p.text}
          </text>
        </g>
      ))}
      <g className="v-pop" style={at(0)}>
        <rect x={153} y={183} width={14} height={14} rx={3} className="v-query" />
      </g>
      <Typed text={leftQ} start={0.15} x={160} y={222} textAnchor="middle" className="v-text v-small v-query-text" />
      <text x={160} y={252} textAnchor="middle" className="v-label t-pink v-stamp v-fade" style={at(leftLines + 0.7)}>
        equally similar · which is current?
      </text>

      {/* Right: the linked fact is not similar to the query, so it is never found. */}
      <line x1={420} y1={190} x2={395} y2={85} pathLength={1} className="v-link v-draw" style={at(rightLines)} />
      <circle cx={395} cy={85} r={8} className="v-dot t-blue" />
      <text x={395} y={69} textAnchor="middle" className="v-text v-small">
        Ivy reports to Bob
      </text>
      <line x1={420} y1={190} x2={575} y2={110} className="v-link is-missed v-flash" style={at(missedAt)} />
      <circle cx={575} cy={110} r={8} className="v-dot t-purple" />
      <text x={630} y={94} textAnchor="end" className="v-text v-small">
        Bob lives in Vancouver
      </text>
      <g className="v-pop" style={at(right)}>
        <rect x={413} y={183} width={14} height={14} rx={3} className="v-query" />
      </g>
      {/* Set 10% of the width right of the query, clear of the divider. */}
      <Typed text={rightQ} start={right + 0.15} x={484} y={222} textAnchor="middle" className="v-text v-small v-query-text" />
      <text x={555} y={172} textAnchor="middle" className="v-label t-pink v-stamp v-blink" style={at(missedAt + 0.4)}>
        ✕ never retrieved
      </text>
    </svg>
  )
}

/* ---------- Scenes drawn once ---------- */

/** Dashes from (x1, y) to (x2, y), 4 long with gaps of 4, in drawing order: from x1 towards x2. */
function dashes(x1: number, x2: number) {
  const dir = Math.sign(x2 - x1)
  const out: [number, number][] = []
  for (let a = x1; dir * (x2 - a) > 0; a += dir * 8) out.push([a, dir * (x2 - a) > 4 ? a + dir * 4 : x2])
  return out
}

/**
 * Three engineers, each with an agent, and project knowledge scattered among them. The people, agents and notes are
 * always drawn; the broken link between each pair of agents builds: its dashes run in from both ends, then the circle
 * closes around the gap as the cross fades in inside it.
 */
export function TeamScene() {
  const people = [
    { name: 'Mark', x: 110, tone: 'blue' as Tone, scraps: ['chat history', 'meeting notes'] },
    { name: 'Ivy', x: 320, tone: 'pink' as Tone, scraps: ['chat history', 'Linear issue'] },
    { name: 'Alex', x: 530, tone: 'green' as Tone, scraps: ['chat history', 'GitHub PR'] },
  ]
  const r = 11
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      {people.map((p) => (
        <g key={p.name}>
          <line x1={p.x} y1={72} x2={p.x} y2={132} className="v-link" />
          <g className={`t-${p.tone}`}>
            <circle cx={p.x} cy={50} r={22} className="v-shape" />
            <text x={p.x} y={56} textAnchor="middle" className="v-text">
              {p.name[0]}
            </text>
          </g>
          <text x={p.x + 30} y={44} className="v-text v-small">
            {p.name}
          </text>
          <g className={`t-${p.tone}`}>
            <rect x={p.x - 38} y={132} width={76} height={34} rx={6} className="v-shape" />
            <text x={p.x} y={154} textAnchor="middle" className="v-label">
              agent
            </text>
          </g>
          {p.scraps.map((s, k) => (
            <g key={s} className="t-grey">
              <rect x={p.x - 62 + k * 18} y={196 + k * 34} width={s.length * 7 + 18} height={24} rx={4} className="v-shape" />
              <text x={p.x - 53 + k * 18} y={212 + k * 34} className="v-label">
                {s}
              </text>
            </g>
          ))}
        </g>
      ))}
      {[215, 425].map((x, i) => {
        const start = i * 0.5
        const left = dashes(x - 60, x - r)
        const right = dashes(x + 60, x + r)
        const step = 0.4 / left.length
        return (
          <g key={x}>
            {[left, right].map((side, s) =>
              side.map(([a, b], k) => (
                <line key={`${s}-${k}`} x1={a} y1={149} x2={b} y2={149} className="v-dash v-fade" style={at(start + k * step)} />
              )),
            )}
            <circle cx={x} cy={149} r={r} pathLength={1} className="v-cross v-draw" style={at(start + 0.45)} />
            <text x={x} y={153} textAnchor="middle" className="v-label t-pink v-stamp v-fade" style={at(start + 0.55)}>
              ✕
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** The whole history sent with every request: the window overflows and the middle gets lost. */
export function BloatScene() {
  const bars = 16
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      <rect x={40} y={60} width={300} height={196} rx={8} className="v-window" />
      <text x={40} y={274} className="v-label v-heading">
        CONTEXT WINDOW
      </text>
      {Array.from({ length: bars }, (_, i) => {
        const y = 236 - i * 15
        const middle = i > 4 && i < 11
        return (
          <rect
            key={i}
            x={56 + ((i * 37) % 40)}
            y={y}
            width={180 + ((i * 53) % 80)}
            height={11}
            rx={3}
            className={`v-bar t-${i >= 13 ? 'pink' : middle ? 'grey' : 'blue'} v-pop`}
            style={at(0.1 + i * 0.12)}
          />
        )
      })}
      <path d="M30 165 h-8 v-75 h8" pathLength={1} className="v-link v-draw" style={at(1.1)} />
      <text x={18} y={130} textAnchor="end" className="v-label t-pink v-stamp v-fade" style={at(1.3)}>
        lost
      </text>
      <text x={380} y={84} className="v-label v-heading v-fade" style={at(0.2)}>
        TOKENS PER REQUEST
      </text>
      <rect x={380} y={94} width={220} height={14} rx={7} className="v-track" />
      {/* The meter fills from the left over 2.4s as the messages arrive; token cost is up from the start, lost in
          the middle pops up when the meter is half full, and response quality when it is 98% full. */}
      <rect x={380} y={94} width={220} height={14} rx={7} className="v-meter v-grow is-from-left" style={at(0.2)} />
      {[
        { t: 'token cost ↑', at: 0.2 },
        { t: 'lost in the middle', at: 1.4 },
        { t: 'response quality ↓', at: 2.38 },
      ].map(({ t, at: when }, i) => (
        <g key={t} className="v-pop t-pink" style={at(when)}>
          <rect x={380} y={136 + i * 40} width={t.length * 8 + 26} height={28} rx={14} className="v-shape" />
          <text x={393} y={154 + i * 40} className="v-text v-small">
            {t}
          </text>
        </g>
      ))}
    </svg>
  )
}

/** Episodes flow in from where the team works; context flows out to each agent. Only the flowing dots move, while hovered. */
export function ArchScene() {
  const sources = ['agent chats', 'meeting notes', 'Linear', 'GitHub']
  const agents = ["Mark's agent", "Ivy's agent", "Alex's agent"]
  const inPaths = sources.map((_, i) => `M150 ${58 + i * 60} C190 ${58 + i * 60} 190 150 236 150`)
  const outPaths = agents.map((_, i) => `M404 150 C450 150 450 ${80 + i * 70} 486 ${80 + i * 70}`)
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      {[...inPaths, ...outPaths].map((d, i) => (
        <g key={d}>
          <path d={d} className="v-link" />
          <circle r={4} className={`v-flow t-${i < inPaths.length ? 'yellow' : 'green'}`} style={{ offsetPath: `path('${d}')`, ...at(i * 0.27) }} />
        </g>
      ))}
      {sources.map((s, i) => (
        <g key={s} className="t-grey">
          <rect x={20} y={40 + i * 60} width={130} height={36} rx={6} className="v-shape" />
          <text x={85} y={63 + i * 60} textAnchor="middle" className="v-label">
            {s}
          </text>
        </g>
      ))}
      <text x={193} y={30} textAnchor="middle" className="v-label v-stamp">
        episodes
      </text>
      <text x={445} y={30} textAnchor="middle" className="v-label v-stamp">
        context
      </text>
      <g className="t-yellow">
        <rect x={236} y={30} width={168} height={236} rx={10} className="v-shape" />
        <text x={320} y={54} textAnchor="middle" className="v-text">
          Kairos
        </text>
      </g>
      {[
        { label: 'API', x: 252, y: 70, w: 136, tone: 'blue' },
        { label: 'Graphiti', x: 252, y: 128, w: 136, tone: 'purple' },
        { label: 'Neo4j', x: 252, y: 196, w: 64, tone: 'green' },
        { label: 'Postgres', x: 324, y: 196, w: 64, tone: 'blue' },
      ].map((b) => (
        <g key={b.label} className={`t-${b.tone}`}>
          <rect x={b.x} y={b.y} width={b.w} height={40} rx={6} className="v-shape" />
          <text x={b.x + b.w / 2} y={b.y + 25} textAnchor="middle" className="v-label">
            {b.label}
          </text>
        </g>
      ))}
      {agents.map((a, i) => (
        <g key={a} className="t-green">
          <rect x={486} y={62 + i * 70} width={134} height={36} rx={6} className="v-shape" />
          <text x={553} y={85 + i * 70} textAnchor="middle" className="v-label">
            {a}
          </text>
        </g>
      ))}
    </svg>
  )
}

/** Seconds between one entity's extraction and the next (ExtractScene). */
const EXTRACT_STEP = 1.3
/** How long a word's highlight takes to fill. */
const MARK_FILL = 0.5

/** The source text of one episode, always drawn, with the entities in it marked one after another. */
export function EpisodeScene({ source, parts }: { source: string; parts: (string | { mark: string; tone: Tone })[] }) {
  let n = 0
  return (
    <div className="v-card">
      <p className="v-card-meta">Episode · {source}</p>
      <p className="v-card-text">
        {parts.map((p, i): ReactNode =>
          typeof p === 'string' ? (
            p
          ) : (
            <mark key={i} className={`v-mark t-${p.tone}`} style={at(0.2 + n++ * EXTRACT_STEP)}>
              {p.mark}
            </mark>
          ),
        )}
      </p>
    </div>
  )
}

/**
 * Extraction: each marked word in the episode is highlighted, then a copy of it, still shaped like the highlight,
 * slides down from the word to its place and becomes the entity's rounded node, while the highlighted word stays in
 * the text. The slide starts from wherever the word sits, so
 * each entity's offset to its word is measured (and measured again when the figure is resized).
 */
export function ExtractScene({ source, parts }: { source: string; parts: (string | { mark: string; tone: Tone })[] }) {
  const root = useRef<HTMLDivElement>(null)
  const marks = parts.filter((p) => typeof p !== 'string')
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const measure = () => {
      const words = el.querySelectorAll<HTMLElement>('.v-mark')
      el.querySelectorAll<HTMLElement>('.v-entity-slot').forEach((slot, k) => {
        const word = words[k]?.getBoundingClientRect()
        const home = slot.getBoundingClientRect()
        if (!word) return
        const entity = slot.lastElementChild as HTMLElement
        entity.style.setProperty('--dx', `${word.left + word.width / 2 - (home.left + home.width / 2)}px`)
        entity.style.setProperty('--dy', `${word.top + word.height / 2 - (home.top + home.height / 2)}px`)
        entity.style.setProperty('--word-size', getComputedStyle(words[k]).fontSize)
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={root} className="v-extract">
      <EpisodeScene source={source} parts={parts} />
      <div className="v-entities">
        {marks.map((m, k) => (
          <span key={m.mark} className="v-entity-slot">
            {/* An unseen copy holds the slot at the node's final size while the entity changes shape. */}
            <span className={`v-entity is-sizer t-${m.tone}`} aria-hidden="true">
              {m.mark}
            </span>
            <span className={`v-entity t-${m.tone}`} style={at(0.2 + k * EXTRACT_STEP + MARK_FILL)}>
              {m.mark}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** A graph's ingestion config, one part at a time. */
export function ConfigScene({ rows }: { rows: { key: string; value: string }[] }) {
  return (
    <dl className="v-card v-config">
      {rows.map((r, i) => (
        <div key={r.key} className="v-config-row v-rise" style={at(0.2 + i * 0.4)}>
          <dt>{r.key}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A comparison table: the products as columns, then one row of answers at a time. `ours` is the highlighted column. */
export function TableScene({
  columns,
  rows,
  ours,
}: {
  columns: string[]
  rows: { label: string; cells: string[] }[]
  ours?: string
}) {
  const mark = (cell: string) => (cell === 'yes' ? '✓' : cell === 'no' ? '✕' : cell)
  return (
    <div className="v-table" style={{ '--cols': columns.length } as CSSProperties} role="table">
      <span />
      {columns.map((c, i) => (
        <span key={c} className={c === ours ? 'v-table-head v-pop is-ours' : 'v-table-head v-pop'} style={at(i * 0.12)}>
          {c}
        </span>
      ))}
      {rows.map((r, ri) => (
        <div key={r.label} className="v-table-row" role="row">
          <span className="v-table-label v-fade" style={at(0.7 + ri * 0.35)}>
            {r.label}
          </span>
          {r.cells.map((cell, ci) => (
            <span
              key={columns[ci]}
              className={[
                'v-table-cell v-pop',
                cell === 'no' ? 'is-no' : cell === 'yes' ? 'is-yes' : 'is-note',
                columns[ci] === ours ? 'is-ours' : '',
              ].join(' ')}
              style={at(0.8 + ri * 0.35 + ci * 0.06)}
            >
              {mark(cell)}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

/* ---------- Pipeline: end user, application and LLM, one row per request ---------- */

export interface PipelineRow {
  /** A tag before the row, such as "request 2". */
  tag?: string
  /** What the application sends to the LLM with the request, drawn on the line between them. */
  context?: string
}

/**
 * The end user, the application and the LLM, side by side and joined by lines, one row per request. On hover a
 * request runs out to the LLM along each row (yellow) and the answer runs back (green).
 */
export function PipelineScene({ names, rows }: { names: [string, string, string]; rows: PipelineRow[] }) {
  const tagW = rows.some((r) => r.tag) ? 86 : 0
  const contextW = Math.max(0, ...rows.map((r) => (r.context ? r.context.length * 6.6 + 24 : 0)))
  const boxW = 120
  const userX = 20 + tagW
  const appX = userX + boxW + 80
  const llmX = appX + boxW + Math.max(80, contextW + 50)
  const width = llmX + boxW + 20
  const rowH = 64
  const top = 40
  const height = top + rows.length * rowH + 4
  // Narrow rows are centred in a wider frame, so their boxes and type come out the size of the other figures'.
  const pad = Math.max(0, (720 - width) / 2)
  const columns = [
    { x: userX, label: 'end user', tone: 'blue' },
    { x: appX, label: 'application', tone: 'purple' },
    { x: llmX, label: 'LLM', tone: 'green' },
  ]
  return (
    <svg viewBox={`${-pad} 0 ${width + 2 * pad} ${height}`} className="v-svg" role="img">
      {columns.map((c) => (
        <text key={c.label} x={c.x + boxW / 2} y={22} textAnchor="middle" className="v-label v-stamp">
          {c.label}
        </text>
      ))}
      {rows.map((row, i) => {
        const y = top + i * rowH + 22
        const toApp = `M${userX + boxW} ${y} L${appX} ${y}`
        const toLlm = `M${appX + boxW} ${y} L${llmX} ${y}`
        const back = (d: string) => d.replace(/M(\S+) (\S+) L(\S+) (\S+)/, 'M$3 $4 L$1 $2')
        const flows = [
          { d: toApp, tone: 'yellow', at: i * 0.5 },
          { d: toLlm, tone: 'yellow', at: i * 0.5 + 0.45 },
          { d: back(toLlm), tone: 'green', at: i * 0.5 + 0.9 },
          { d: back(toApp), tone: 'green', at: i * 0.5 + 1.35 },
        ]
        const chipW = row.context ? row.context.length * 6.6 + 24 : 0
        const chipX = (appX + boxW + llmX) / 2 - chipW / 2
        return (
          <g key={i}>
            {row.tag && (
              <text x={20} y={y + 4} className="v-label v-stamp">
                {row.tag}
              </text>
            )}
            <path d={toApp} className="v-link" />
            <path d={toLlm} className="v-link" />
            {flows.map((f) => (
              <circle key={f.d + f.tone} r={4} className={`v-flow t-${f.tone}`} style={{ offsetPath: `path('${f.d}')`, ...at(f.at) }} />
            ))}
            {names.map((name, k) => (
              <g key={k} className={`t-${columns[k].tone}`}>
                <rect x={columns[k].x} y={y - 18} width={boxW} height={36} rx={6} className="v-shape" />
                <text x={columns[k].x + boxW / 2} y={y + 4} textAnchor="middle" className="v-label">
                  {name}
                </text>
              </g>
            ))}
            {row.context && (
              <g className="t-yellow">
                <rect x={chipX} y={y - 12} width={chipW} height={24} rx={12} className="v-shape" />
                <text x={chipX + chipW / 2} y={y + 4} textAnchor="middle" className="v-label">
                  {row.context}
                </text>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- Memory flow: what one session saves to a memory database, and what the next gets back ---------- */

/**
 * Two sessions of the pipeline, one above the other, with a memory database between them: the first session's context
 * is extracted into it, and the second session's context is retrieved from it. On hover a dot runs the whole way down.
 */
export function MemoryFlowScene({
  extract,
  retrieve,
  before,
  after,
}: {
  /** What is extracted from the first session, and retrieved for the second. */
  extract: string
  retrieve: string
  /** The first and second sessions' context. */
  before: string
  after: string
}) {
  const boxW = 120
  const chip = (text: string) => text.length * 6.6 + 24
  const userX = 106
  const appX = userX + boxW + 70
  const llmX = appX + boxW + Math.max(chip(before), chip(after)) + 50
  const width = llmX + boxW + 20
  const midX = (appX + boxW + llmX) / 2
  const rowY = [52, 282]
  const dbTop = 146
  const dbH = 46
  const down = `M${midX} ${rowY[0] + 12} L${midX} ${rowY[1] - 12}`
  const columns = [
    { x: userX, name: 'end user', tone: 'blue' },
    { x: appX, name: 'chatbot', tone: 'purple' },
    { x: llmX, name: 'LLM', tone: 'green' },
  ]
  return (
    <svg viewBox={`0 0 ${width} 312`} className="v-svg" role="img">
      <path d={down} className="v-link" />
      <circle r={4} className="v-flow t-yellow" style={{ offsetPath: `path('${down}')` }} />
      <text x={midX + 12} y={(rowY[0] + dbTop) / 2 + 8} className="v-label v-stamp">
        extract ({extract})
      </text>
      <text x={midX + 12} y={(dbTop + dbH + rowY[1]) / 2 + 2} className="v-label v-stamp">
        retrieve ({retrieve})
      </text>
      <g className="t-pink">
        <rect x={midX - 100} y={dbTop} width={200} height={dbH} rx={8} className="v-shape" />
        <text x={midX} y={dbTop + 27} textAnchor="middle" className="v-label">
          memory database
        </text>
      </g>
      {rowY.map((y, i) => {
        const context = i === 0 ? before : after
        const w = chip(context)
        return (
          <g key={y}>
            <text x={20} y={y + 4} className="v-label v-stamp">
              session {i + 1}
            </text>
            <path d={`M${userX + boxW} ${y} L${appX} ${y} M${appX + boxW} ${y} L${llmX} ${y}`} className="v-link" />
            {columns.map((c) => (
              <g key={c.name} className={`t-${c.tone}`}>
                <rect x={c.x} y={y - 18} width={boxW} height={36} rx={6} className="v-shape" />
                <text x={c.x + boxW / 2} y={y + 4} textAnchor="middle" className="v-label">
                  {c.name}
                </text>
              </g>
            ))}
            <g className="t-yellow">
              <rect x={midX - w / 2} y={y - 12} width={w} height={24} rx={12} className="v-shape" />
              <text x={midX} y={y + 4} textAnchor="middle" className="v-label">
                {context}
              </text>
            </g>
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- Facts with validity windows: an episode stored as a fact, and an older fact it invalidates ---------- */

interface StoredFact {
  text: string
  validAt: string
  invalidAt?: string
}

/**
 * An episode on the left, stored as a fact with the date it became true. With `similar`, the new fact pulls out a
 * similar older fact, finds that it contradicts it, and marks the older fact invalid from the new one's date.
 */
export function FactScene({
  episode,
  fact,
  similar,
}: {
  episode: { title: string; text: string }
  fact: StoredFact
  similar?: StoredFact
}) {
  const factX = 430
  const factW = 310
  const box = (f: StoredFact, y: number, tone: Tone, d: number, invalid?: string) => (
    <g className={`t-${tone} v-fade`} style={at(d)}>
      <rect x={factX} y={y} width={factW} height={invalid ? 86 : 64} rx={8} className="v-shape" />
      <text x={factX + 16} y={y + 26} className="v-label">
        {f.text}
      </text>
      <text x={factX + 16} y={y + 48} className="v-label v-stamp">
        valid_at · {f.validAt}
      </text>
      {invalid && (
        <>
          <line x1={factX + 12} y1={y + 22} x2={factX + 16 + f.text.length * 6.6} y2={y + 22} pathLength={1} className="v-strike v-draw" style={at(d + 1.2)} />
          <g className="t-pink v-pop" style={at(d + 1.2)}>
            <text x={factX + 16} y={y + 70} className="v-label v-stamp">
              invalid_at · {invalid}
            </text>
          </g>
        </>
      )}
    </g>
  )
  return (
    <svg viewBox={`0 0 760 ${similar ? 282 : 104}`} className="v-svg" role="img">
      <g className="t-blue">
        <rect x={20} y={20} width={300} height={64} rx={8} className="v-shape" />
        <text x={36} y={44} className="v-label v-stamp">
          {episode.title}
        </text>
        <text x={36} y={68} className="v-label">
          {episode.text}
        </text>
      </g>
      <line x1={320} y1={52} x2={factX} y2={52} pathLength={1} className="v-link v-draw" style={at(0.2)} />
      <text x={(320 + factX) / 2} y={44} textAnchor="middle" className="v-label v-stamp">
        stored as
      </text>
      {box(fact, 20, 'green', 0.6)}
      {similar && (
        <>
          <line x1={factX + factW / 2} y1={84} x2={factX + factW / 2} y2={176} pathLength={1} className="v-link v-draw" style={at(1.2)} />
          <text x={factX + factW / 2 + 12} y={134} className="v-label v-stamp">
            find similar facts
          </text>
          <g className="t-pink v-fade" style={at(2.2)}>
            <text x={factX - 16} y={214} textAnchor="end" className="v-label v-stamp">
              contradicts the new fact? yes
            </text>
          </g>
          {box(similar, 176, 'grey', 1.6, similar.invalidAt)}
        </>
      )}
    </svg>
  )
}
