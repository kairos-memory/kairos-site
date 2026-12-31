/**
 * The case study's diagrams, after the explainers on samwho.dev: soft shapes in a few pastel tones that build
 * themselves up step by step. Each scene is drawn complete; the first hover (or focus, or tap) on its figure plays the
 * build once (visuals.css). An element's start time is its --d, set with at().
 */
import type React from 'react'
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import claudeLogo from '../assets/claude-logo.svg'

export type Tone = 'blue' | 'pink' | 'yellow' | 'green' | 'purple' | 'grey'

/** When an element starts to appear, in seconds after the hover begins. */
export const at = (seconds: number) => ({ '--d': `${seconds}s` }) as CSSProperties

/* ---------- Chat ---------- */

export type ChatLine =
  | { who: string; side: 'user' | 'ai'; text: string; at: number }
  | { divider: string; at: number }

/** A conversation, one bubble at a time, or all at once when `still`. */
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
          <p key={i} className={`v-chat-divider t-pink${still ? '' : ' v-fade'}`} style={at(line.at)}>
            {line.divider}
          </p>
        ) : (
          <div
            key={i}
            className={`v-bubble is-${line.side}${still ? '' : ' v-rise'}`}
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

/* ---------- Request and response ---------- */

function RequestArrows({ sendAt, returnAt }: { sendAt: number; returnAt: number }) {
  return (
    <div className="v-request-arrows">
      <div className="t-blue" style={at(sendAt)} />
      <div className="t-green" style={at(returnAt)} />
    </div>
  )
}

export function AgentRequestScene({ withHistory = false }: { withHistory?: boolean }) {
  const answerAt = withHistory ? 2.85 : 1.6
  const question = withHistory
    ? 'What payment methods do we support?'
    : 'What are some common payment methods for an e-commerce application?'
  return (
    <div className="v-request">
      <div className="v-bubble t-blue">{question}</div>
      <div className="v-request-flow" role="img" aria-label="Mark sends a query to the Claude app. Claude forwards it to the LLM. The LLM generates an answer and Claude returns it to Mark.">
        <div className="v-request-node t-blue">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="10" r="5" />
            <path d="M6 27v-2a10 7 0 0 1 20 0v2Z" />
          </svg>
          Mark
        </div>
        <RequestArrows sendAt={0} returnAt={answerAt + 0.75} />
        <div className="v-request-node">
          <img src={claudeLogo} alt="" />
          Claude
        </div>
        <RequestArrows sendAt={0.75} returnAt={answerAt} />
        <div className="v-request-node t-green">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 7a4 4 0 0 0-8 0 5 5 0 0 0-3 8 6 6 0 0 0 2 10 4.5 4.5 0 0 0 9 0V7Z" />
            <path d="M8 7q0 3 3 4M5 15q2 2 5 1m-3 9q0-4 4-4M16 14q-3 0-3-3" />
            <path d="M16 8h5l2-3M16 16h9M16 24h5l2 3" />
            <circle cx="24" cy="4" r="2" />
            <circle cx="27" cy="16" r="2" />
            <circle cx="24" cy="28" r="2" />
          </svg>
          LLM
        </div>
      </div>
      {withHistory && (
        <div className="v-context-window t-green" style={at(1.25)}>
          <strong>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10" cy="10" r="7" />
              <path d="m15 15 6 6M7 10h6m-3-3v6" />
            </svg>
            LLM context window
          </strong>
          <div className="v-context-history v-fade" style={at(1.6)}>
            <span>Chat history</span>
            <div className="v-context-message"><b>Mark</b> Our application only accepts credit cards.</div>
            <div className="v-context-message"><b>LLM</b> Got it. Credit cards only.</div>
          </div>
          <div className="v-context-query t-blue v-fade" style={at(2.15)}>
            <span>New request</span>
            <div className="v-context-message"><b>Mark</b> {question}</div>
          </div>
        </div>
      )}
      <div className="v-bubble t-green v-rise" style={at(answerAt)}>
        {withHistory
          ? 'Your application only accepts credit cards.'
          : 'Common options include credit cards, digital wallets and bank transfers.'}
      </div>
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
  /** Drawn faintly: part of the graph, but not of what the figure shows. */
  quiet?: boolean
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
  /** Drawn faintly, like a quiet node. */
  quiet?: boolean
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
  children,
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
  /** Drawn over the graph. */
  children?: ReactNode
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
          <g key={i} className={e.quiet ? 'v-quiet' : undefined}>
            <path
              d={`M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`}
              pathLength={1}
              className={`v-edge v-draw${e.invalidAt !== undefined ? ' is-invalid' : ''}`}
              style={at(start)}
            />
            <g className="v-fade" style={at(start + 0.35)}>
              <rect x={lx - labelWidth / 2} y={ly - 11} width={labelWidth} height={20} rx={4} className="v-edge-tag" />
              <text x={lx} y={ly + 4} textAnchor="middle" className="v-label">
                {e.label} {b.y - a.y > Math.abs(b.x - a.x) ? '↓' : '→'}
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
            {/* Keeps the edges from showing through a faint node. */}
            {n.quiet && <rect x={n.x - w / 2} y={n.y - 18} width={w} height={36} rx={18} className="v-backing" />}
            <g className={n.quiet ? 'v-quiet' : undefined}>
              <rect x={n.x - w / 2} y={n.y - 18} width={w} height={36} rx={18} className="v-shape" />
              <text x={n.x} y={n.y + 5} textAnchor="middle" className="v-text">
                {n.label}
              </text>
            </g>
          </g>
        )
      })}
      {children}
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

/* ---------- Vector search failures ---------- */

/** The three axes of an embedding plot, as the screen offset of each one's tip from the origin. */
const AXES = { left: [-130, 65], right: [130, 65], up: [0, -118] } as const

/** The faces between the axes, each with the colour of the facts that gather there. */
const FACES = [
  { a: AXES.left, b: AXES.up, tone: 'blue' },
  { a: AXES.right, b: AXES.up, tone: 'yellow' },
  { a: AXES.left, b: AXES.right, tone: 'green' },
] as const

/** The other facts in the store: fixed, scattered points on each face, with a stray here and there. */
const SCATTER = (() => {
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return FACES.flatMap(({ a, b, tone }) =>
    Array.from({ length: 26 }, (_, i) => {
      const [u, v] = [0.06 + random() * 0.9, 0.06 + random() * 0.9]
      return { x: a[0] * u + b[0] * v, y: a[1] * u + b[1] * v, r: 1.6 + random() * 2.2, tone: i % 6 === 5 ? 'purple' : tone }
    }),
  )
})()

/** A 3D plot of embeddings, with its origin at (x, y): axes, a faint grid on each face, and the store's other facts. */
function EmbeddingPlot({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {FACES.flatMap(({ a, b, tone }) =>
        [1 / 3, 2 / 3, 1].flatMap((t) => [
          <line key={`${tone}-a${t}`} x1={a[0] * t} y1={a[1] * t} x2={a[0] * t + b[0]} y2={a[1] * t + b[1]} className="v-rule" />,
          <line key={`${tone}-b${t}`} x1={b[0] * t} y1={b[1] * t} x2={b[0] * t + a[0]} y2={b[1] * t + a[1]} className="v-rule" />,
        ]),
      )}
      {SCATTER.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} className={`v-embedding t-${p.tone}`} />
      ))}
      {Object.entries(AXES).map(([name, [dx, dy]]) => {
        const size = Math.hypot(dx, dy)
        const [ux, uy] = [dx / size, dy / size]
        return (
          <g key={name}>
            <line x1={0} y1={0} x2={dx} y2={dy} className="v-link" />
            <path
              d={`M${dx + ux * 7} ${dy + uy * 7} L${dx - uy * 3.5} ${dy + ux * 3.5} L${dx + uy * 3.5} ${dy - ux * 3.5} Z`}
              className="v-arrow-head"
            />
          </g>
        )
      })}
    </g>
  )
}

/**
 * The two ways vector search alone goes wrong, side by side, each in a plot of the stored facts' embeddings. The facts
 * are always drawn; the question is the square in the plot, with its words below. Left first: the question is typed and lines reach two equally similar facts. Two seconds in, the
 * right side: the question is typed, the similar fact is found, and the line to the linked fact, far off in the plot,
 * flashes up and goes as "never retrieved" blinks.
 */
export function FailureScene() {
  const leftQ = '“Where does Ivy work?”'
  const rightQ = '“Where does Ivy’s manager live?”'
  const leftLines = typedEnd(leftQ, 0.15) + 0.1
  const right = 2
  const rightLines = typedEnd(rightQ, right + 0.15) + 0.1
  const missedAt = rightLines + 0.5
  return (
    <svg viewBox="0 0 640 366" className="v-svg" role="img">
      <line x1={320} y1={20} x2={320} y2={350} className="v-rule" />
      <text x={20} y={30} className="v-label v-heading">
        TEMPORAL BLINDNESS
      </text>
      <text x={340} y={30} className="v-label v-heading">
        RELATIONAL BLINDNESS
      </text>
      <EmbeddingPlot x={160} y={176} />
      <EmbeddingPlot x={480} y={176} />

      {/* Left: two equally similar facts; nothing says which is current. */}
      {[
        { x: 70, y: 112, labelX: 20, labelY: 98, text: 'Ivy works at Google' },
        { x: 138, y: 118, labelX: 149, labelY: 123, text: 'Ivy works at Shopify' },
      ].map((p, i) => (
        <g key={p.text}>
          <line x1={100} y1={162} x2={p.x} y2={p.y} pathLength={1} className="v-edge v-draw" style={at(leftLines + i * 0.2)} />
          <circle cx={p.x} cy={p.y} r={6} className="v-embedding is-named t-blue" />
          <text x={p.labelX} y={p.labelY} className="v-text v-small v-halo">
            {p.text}
          </text>
        </g>
      ))}
      <g className="v-pop" style={at(0)}>
        <rect x={94} y={156} width={12} height={12} rx={3} className="v-query" />
        <rect x={74} y={319} width={12} height={12} rx={3} className="v-query" />
      </g>
      <Typed text={leftQ} start={0.15} x={94} y={330} className="v-text v-small v-query-text" />
      <text x={160} y={354} textAnchor="middle" className="v-label t-pink v-stamp v-fade" style={at(leftLines + 0.7)}>
        equally similar · which is current?
      </text>

      {/* Right: the linked fact is not similar to the query, so it is never found. */}
      <line x1={425} y1={162} x2={398} y2={112} pathLength={1} className="v-edge v-draw" style={at(rightLines)} />
      <circle cx={398} cy={112} r={6} className="v-embedding is-named t-blue" />
      <text x={398} y={98} textAnchor="middle" className="v-text v-small v-halo">
        Ivy reports to Bob
      </text>
      <line x1={425} y1={162} x2={575} y2={126} className="v-link is-missed v-flash" style={at(missedAt)} />
      <circle cx={575} cy={126} r={6} className="v-embedding is-named t-yellow" />
      <text x={632} y={112} textAnchor="end" className="v-text v-small v-halo">
        Bob lives in Vancouver
      </text>
      <g className="v-pop" style={at(right)}>
        <rect x={419} y={156} width={12} height={12} rx={3} className="v-query" />
        <rect x={366} y={319} width={12} height={12} rx={3} className="v-query" />
      </g>
      <Typed text={rightQ} start={right + 0.15} x={386} y={330} className="v-text v-small v-query-text" />
      <text x={572} y={150} textAnchor="middle" className="v-label t-pink v-stamp v-blink" style={at(missedAt + 0.4)}>
        ✕ never retrieved
      </text>
    </svg>
  )
}

/* ---------- The same two questions, answered by a graph ---------- */

/**
 * FailureScene's two examples again, each on the same small graph. Left first: the new fact is typed, reaches Ivy's
 * node, and strikes out the job it contradicts. Then the right: the question is typed, and the edges from Ivy to Bob to
 * Vancouver are followed to the answer.
 */
export function GraphAnswersScene() {
  const newFact = '“Ivy retired from her job”'
  const question = '“Where does Ivy’s manager live?”'
  const struck = typedEnd(newFact, 0.15) + 0.4
  const right = struck + 1.2
  const hop = typedEnd(question, right + 0.15) + 0.3
  const graph = (id: string, x: number, quiet: string[]): GNode[] =>
    (
      [
        { id: 'ivy', label: 'Ivy', x: 62, y: 104, tone: 'blue' },
        { id: 'google', label: 'Google', x: 262, y: 104, tone: 'green' },
        { id: 'bob', label: 'Bob', x: 62, y: 204, tone: 'purple' },
        { id: 'vancouver', label: 'Vancouver', x: 254, y: 204, tone: 'yellow' },
      ] as const
    ).map((n) => ({ ...n, id: `${id}-${n.id}`, x: x + n.x, quiet: quiet.includes(n.id) }))
  return (
    <GraphScene
      stillNodes
      height={310}
      stampOffset={23}
      nodes={[...graph('l', 0, ['bob', 'vancouver']), ...graph('r', 320, ['google'])]}
      edges={[
        { from: 'l-ivy', to: 'l-google', label: 'WORKS_AT', at: 0, invalidAt: struck, stamps: [{ text: 'invalidated', at: struck + 0.4, tone: 'pink' }] },
        { from: 'l-ivy', to: 'l-bob', label: 'REPORTS_TO', at: 0, quiet: true },
        { from: 'l-bob', to: 'l-vancouver', label: 'LIVES_IN', at: 0, quiet: true },
        { from: 'r-ivy', to: 'r-google', label: 'WORKS_AT', at: 0, quiet: true },
        { from: 'r-ivy', to: 'r-bob', label: 'REPORTS_TO', at: hop },
        { from: 'r-bob', to: 'r-vancouver', label: 'LIVES_IN', at: hop + 0.8 },
      ]}
    >
      <line x1={320} y1={20} x2={320} y2={294} className="v-rule" />
      {[
        { x: 0, title: 'TEMPORAL REASONING', text: newFact, textX: 64, start: 0, note: 'the old fact is found and invalidated', tone: 'pink', noteAt: struck + 0.6 },
        { x: 320, title: 'RELATIONAL REASONING', text: question, textX: 46, start: right, note: 'two edges to the answer · Vancouver', tone: 'green', noteAt: hop + 1.6 },
      ].map((p) => (
        <g key={p.title}>
          <text x={p.x + 20} y={30} className="v-label v-heading">
            {p.title}
          </text>
          <line x1={p.x + 62} y1={60} x2={p.x + 62} y2={86} pathLength={1} className="v-edge v-draw" style={at(p.start + 0.2)} />
          <g className="v-pop" style={at(p.start)}>
            <rect x={p.x + 56} y={48} width={12} height={12} rx={3} className="v-query" />
            <rect x={p.x + p.textX} y={255} width={12} height={12} rx={3} className="v-query" />
          </g>
          <Typed text={p.text} start={p.start + 0.15} x={p.x + p.textX + 20} y={266} className="v-text v-small v-query-text" />
          <text x={p.x + 160} y={290} textAnchor="middle" className={`v-label t-${p.tone} v-stamp v-fade`} style={at(p.noteAt)}>
            {p.note}
          </text>
        </g>
      ))}
    </GraphScene>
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

/** Each agent has its own chat history. The documents below belong to all three engineers. */
export function TeamScene() {
  const people = [
    { name: 'Mark', tone: 'blue' },
    { name: 'Ivy', tone: 'pink' },
    { name: 'Alex', tone: 'green' },
  ]
  const r = 11
  return (
    <svg
      viewBox="0 0 540 274"
      className="v-svg v-team"
      role="img"
      aria-label="Mark, Ivy and Alex each have an agent with a private chat history. They share meeting notes, Linear issues and GitHub pull requests."
    >
      {people.map((person, i) => (
        <g key={person.name} className={`t-${person.tone}`} transform={`translate(${90 + i * 180} 0)`}>
          <line y1={50} y2={124} className="v-link" />
          <circle cy={31} r={19} className="v-shape" />
          <text y={37} textAnchor="middle" className="v-text">
            {person.name[0]}
          </text>
          <text x={26} y={36} className="v-text v-small">
            {person.name}
          </text>
          <rect x={-34} y={73} width={68} height={28} rx={5} className="v-shape" />
          <text y={91} textAnchor="middle" className="v-label">
            agent
          </text>
          <g className="t-grey">
            <rect x={-63} y={124} width={126} height={26} rx={4} className="v-shape" />
            <g className="v-link" transform="translate(-51 136)">
              <rect width={9} height={7} rx={1.5} />
              <path d="M1.5 0 V-2.5 a3 3 0 0 1 6 0 V0" />
            </g>
            <text x={9} y={141} textAnchor="middle" className="v-label">
              chat history
            </text>
          </g>
        </g>
      ))}
      {[180, 360].map((x, i) => {
        const start = i * 0.5
        const left = dashes(x - 51, x - r)
        const right = dashes(x + 51, x + r)
        const step = 0.4 / left.length
        return (
          <g key={x}>
            {[left, right].map((side, s) =>
              side.map(([a, b], k) => (
                <line key={`${s}-${k}`} x1={a} y1={87} x2={b} y2={87} className="v-dash v-fade" style={at(start + k * step)} />
              )),
            )}
            <circle cx={x} cy={87} r={r} pathLength={1} className="v-cross v-draw" style={at(start + 0.45)} />
            <text x={x} y={91} textAnchor="middle" className="v-label t-pink v-stamp v-fade" style={at(start + 0.55)}>
              ✕
            </text>
          </g>
        )
      })}
      <line x1={27} x2={513} y1={174} y2={174} stroke="var(--muted)" strokeWidth={2} strokeLinecap="round" strokeDasharray="0 6" />
      <g className="t-grey">
        <rect x={51} y={204} width={438} height={58} rx={8} fill="var(--code-bg)" stroke="var(--hair)" />
        {people.map((person, i) => (
          <g key={person.name} className={`t-${person.tone}`} transform={`translate(${244 + i * 26} 204)`}>
            <circle r={11} className="v-shape" />
            <text y={4} textAnchor="middle" className="v-label">
              {person.name[0]}
            </text>
          </g>
        ))}
        {['meeting notes', 'Linear issues', 'GitHub PRs'].map((label, i) => (
          <g key={label} transform={`translate(${130 + i * 140} 224)`}>
            <rect x={-62} width={124} height={26} rx={4} fill="var(--paper)" stroke="var(--stroke)" />
            <text y={17} textAnchor="middle" className="v-label">
              {label}
            </text>
          </g>
        ))}
      </g>
    </svg>
  )
}

/**
 * Episodes flow in from where the team works; once the last has arrived, context flows out to each agent. Only the
 * flowing dots move, once, on hover.
 */
export function ArchScene() {
  const sources = ['agent chats', 'meeting notes', 'Linear', 'GitHub']
  const agents = ["Mark's agent", "Ivy's agent", "Alex's agent"]
  const inPaths = sources.map((_, i) => `M150 ${58 + i * 60} C190 ${58 + i * 60} 190 150 236 150`)
  // A dot takes 1.8 s (v-flow in visuals.css), so the last of the four episodes arrives at 2.6 s.
  const startOf = (i: number) => (i < sources.length ? i * 0.27 : 2.7 + (i - sources.length) * 0.27)
  const outPaths = agents.map((_, i) => `M404 150 C450 150 450 ${80 + i * 70} 486 ${80 + i * 70}`)
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      {[...inPaths, ...outPaths].map((d, i) => (
        <g key={d}>
          <path d={d} className="v-link" />
          <circle r={4} className={`v-flow t-${i < inPaths.length ? 'yellow' : 'green'}`} style={{ offsetPath: `path('${d}')`, ...at(startOf(i)) }} />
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

/** Kairos's components, numbered as in the legend (the order of the old Application Architecture table). */
const STACK_PARTS: { name: string; job: string; tone: Tone }[] = [
  { name: 'Python API', job: 'Coordinates ingestion, retrieval, authentication, and graph access.', tone: 'yellow' },
  { name: 'Graphiti', job: 'Handles temporal graph operations, including entity resolution and fact invalidation.', tone: 'purple' },
  {
    name: 'PostgreSQL',
    job: 'Stores application records, credentials, graph ownership, ingestion configurations, and original episodes.',
    tone: 'blue',
  },
  { name: 'Neo4j', job: 'Stores entities, relationships, and their temporal metadata.', tone: 'green' },
  { name: 'Local embedding model', job: 'Generates vector embeddings for semantic search and graph ingestion.', tone: 'pink' },
  { name: 'Dashboard', job: 'Provides an administrative interface for managing applications, graphs, and developer access.', tone: 'yellow' },
  { name: 'MCP server', job: 'Allows AI agents to interact with Kairos through MCP tools.', tone: 'blue' },
  { name: 'External LLM providers', job: 'Support extraction, entity resolution, contradiction detection, and optional reranking.', tone: 'grey' },
]

/** A box with its legend number in a circle at its top-left corner; `part` indexes STACK_PARTS. */
function StackBox({ part, x, y, w, h, label }: { part: number; x: number; y: number; w: number; h: number; label?: string }) {
  const { name, tone } = STACK_PARTS[part]
  return (
    <g className={`t-${tone}`}>
      <rect x={x} y={y} width={w} height={h} rx={6} className="v-shape" />
      <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" className="v-label">
        {label ?? name}
      </text>
      <StackBadge part={part} x={x} y={y} />
    </g>
  )
}

function StackBadge({ part, x, y }: { part: number; x: number; y: number }) {
  return (
    <g className={`t-${STACK_PARTS[part].tone}`}>
      <circle cx={x} cy={y} r={9} className="v-shape" />
      <text x={x} y={y + 3.5} textAnchor="middle" className="v-label">
        {part + 1}
      </text>
    </g>
  )
}

/** An arrow along the points given, its head at the last one. */
function StackArrow({ points }: { points: [number, number][] }) {
  const [[x1, y1], [x2, y2]] = points.slice(-2)
  const a = Math.atan2(y2 - y1, x2 - x1)
  const head = [0, 2.5, -2.5].map((turn, i) => {
    const r = i ? 7 : 0
    return `${x2 - r * Math.cos(a + turn / 6)},${y2 - r * Math.sin(a + turn / 6)}`
  })
  return (
    <g>
      <polyline points={points.map((p) => p.join(',')).join(' ')} className="v-link" />
      <polygon points={head.join(' ')} className="v-arrow-head" />
    </g>
  )
}

/**
 * How Kairos's parts fit together on one Docker Compose host: clients reach the API (directly, or through the MCP
 * server) behind Caddy; the API runs Graphiti in-process over PostgreSQL, Neo4j, the embedding model and external LLMs.
 * Each component carries a number keyed to the legend under it, which says what it is for; on phones the legend opens
 * in a toast when the diagram is tapped.
 */
export function StackScene() {
  const clients = ['AI agents · MCP', 'Python apps · SDK', 'HTTP clients · REST']
  const [legendOpen, setLegendOpen] = useState(false)
  useEffect(() => {
    if (!legendOpen) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setLegendOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [legendOpen])
  // Phones have no room for the legend under the diagram: a tap on the diagram shows it in a toast instead.
  const openLegend = () => matchMedia(STACK_PHONE).matches && setLegendOpen(true)
  return (
    <div className="v-stack">
      <div className="v-stack-scroll" onClick={openLegend}>
        <svg viewBox="0 0 640 470" className="v-svg" role="img" aria-label="Kairos application architecture">
          {clients.map((c, i) => (
            <g key={c} className="t-grey">
              <rect x={20 + i * 207} y={14} width={186} height={40} rx={6} className="v-shape" />
              <text x={113 + i * 207} y={38} textAnchor="middle" className="v-label">
                {c}
              </text>
            </g>
          ))}
          <rect x={8} y={70} width={624} height={322} rx={10} className="v-frame" />
          <text x={620} y={86} textAnchor="end" className="v-label v-heading">
            DOCKER COMPOSE
          </text>
          {[95, 320, 527].map((x) => (
            <StackArrow key={x} points={[[x, 54], [x, 104]]} />
          ))}
          <g className="t-grey">
            <rect x={20} y={104} width={600} height={30} rx={6} className="v-shape" />
            <text x={320} y={123} textAnchor="middle" className="v-label">
              Caddy · HTTPS proxy
            </text>
          </g>
          <StackArrow points={[[95, 134], [95, 164]]} />
          <text x={102} y={153} className="v-label v-stamp">
            /mcp
          </text>
          <StackArrow points={[[410, 134], [410, 164]]} />
          <text x={417} y={153} className="v-label v-stamp">
            /v1
          </text>
          <StackBox part={6} x={20} y={164} w={150} h={80} />
          <StackArrow points={[[170, 204], [200, 204]]} />
          <g className="t-yellow">
            <rect x={200} y={164} width={420} height={142} rx={10} className="v-shape is-frame" />
            <text x={222} y={190} className="v-label">
              Python API · FastAPI
            </text>
          </g>
          <StackBadge part={0} x={200} y={164} />
          <StackBox part={1} x={222} y={212} w={180} h={64} label="Graphiti · in-process" />
          <StackBox part={5} x={424} y={212} w={180} h={64} />
          <StackArrow points={[[200, 280], [105, 280], [105, 340]]} />
          <StackArrow points={[[290, 306], [290, 340]]} />
          <StackArrow points={[[475, 306], [475, 340]]} />
          <StackArrow points={[[600, 306], [600, 414]]} />
          <StackBox part={2} x={20} y={340} w={170} h={40} />
          <StackBox part={3} x={205} y={340} w={170} h={40} />
          <StackBox part={4} x={390} y={340} w={170} h={40} label="Embedding model" />
          <StackBox part={7} x={420} y={414} w={200} h={40} />
        </svg>
        <p className="v-stack-hint">Tap the diagram for the legend</p>
      </div>
      <StackLegend />
      {legendOpen &&
        createPortal(
          <>
            <div className="v-toast-backdrop" onClick={() => setLegendOpen(false)} />
            <div className="v-toast" role="dialog" aria-label="Legend">
              <button type="button" className="v-toast-close" aria-label="Close the legend" onClick={() => setLegendOpen(false)}>
                ×
              </button>
              <StackLegend />
            </div>
          </>,
          document.body,
        )}
    </div>
  )
}

/** The phone layout (visuals.css): the legend leaves the figure and opens in a toast. */
const STACK_PHONE = '(max-width: 560px)'

function StackLegend() {
  return (
    <ol className="v-legend">
      {STACK_PARTS.map((p, i) => (
        <li key={p.name} className={`t-${p.tone}`}>
          <span className="v-legend-num">{i + 1}</span>
          <span>
            <strong>{p.name}</strong> {p.job}
          </span>
        </li>
      ))}
    </ol>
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

/** How good each level in a comparison is, as a class that colours it. */
const LEVELS: Record<string, string> = { None: 'is-best', Low: 'is-good', Medium: 'is-fair', High: 'is-bad' }

/** One answer in a comparison table: a tick, a cross, a coloured level, or plain words. */
function Answer({ cell }: { cell: string }) {
  if (cell !== 'yes' && cell !== 'no') return <span className={`v-table-words ${LEVELS[cell] ?? ''}`}>{cell}</span>
  return (
    <svg viewBox="0 0 20 20" className={cell === 'yes' ? 'v-table-icon is-best' : 'v-table-icon is-bad'} role="img" aria-label={cell === 'yes' ? 'Yes' : 'No'}>
      <path d={cell === 'yes' ? 'M4 10.5l4 4 8-9' : 'M5.5 5.5l9 9M14.5 5.5l-9 9'} />
    </svg>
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
  return (
    <div className="v-table" style={{ '--cols': columns.length } as CSSProperties} role="table">
      <span className="v-table-head" />
      {columns.map((c, i) => (
        <span key={c} className={c === ours ? 'v-table-head is-ours' : 'v-table-head'}>
          <span className="v-table-name v-pop" style={at(i * 0.12)}>
            {c}
          </span>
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
              className={columns[ci] === ours ? 'v-table-cell v-pop is-ours' : 'v-table-cell v-pop'}
              style={at(0.8 + ri * 0.35 + ci * 0.06)}
            >
              <Answer cell={cell} />
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

/* ---------- Memory flow: what one session saves to a memory database, and what the next gets back ---------- */

/**
 * Two sessions of the pipeline, one above the other, with a memory database between them: the first session's context
 * is extracted into it, and the second session's context is retrieved from it.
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
  const columns = [
    { x: userX, name: 'end user', tone: 'blue' },
    { x: appX, name: 'chatbot', tone: 'purple' },
    { x: llmX, name: 'LLM', tone: 'green' },
  ]
  return (
    <svg viewBox={`0 0 ${width} 312`} className="v-svg" role="img">
      <path d={`M${midX} ${rowY[0] + 12} L${midX} ${rowY[1] - 12}`} className="v-link" />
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
