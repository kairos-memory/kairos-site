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

function RequestFlow({ forwardAt = 0.75, answerAt }: { forwardAt?: number; answerAt: number }) {
  return (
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
      <RequestArrows sendAt={forwardAt} returnAt={answerAt} />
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
  )
}

function ZoomIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6M7 10h6m-3-3v6" />
    </svg>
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
      <RequestFlow answerAt={answerAt} />
      {withHistory && (
        <div className="v-context-window t-green v-context-zoom" style={at(1.25)}>
          <strong>
            <ZoomIcon />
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

const turns = [
  { question: 'Which two cards should we test?', answer: 'Visa and Mastercard.' },
  { question: 'Which should we test first?', answer: 'Start with Visa.' },
  { question: 'And after that?', answer: 'Test Mastercard.' },
]

export function PersistentMemoryScene() {
  return (
    <div className="v-request v-conversation">
      <div className="v-store t-pink">
        <strong>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <ellipse cx="12" cy="5" rx="9" ry="3.5" />
            <path d="M3 5v14a9 3.5 0 0 0 18 0V5M3 12a9 3.5 0 0 0 18 0" />
          </svg>
          Memory database
        </strong>
        <div className="v-store-links">
          <div style={at(3)}>Save turn</div>
          <div style={at(0.75)}>Load history</div>
        </div>
      </div>
      <RequestFlow forwardAt={1.5} answerAt={2.25} />
    </div>
  )
}

export function FullContextScene() {
  const interval = 3.4
  return (
    <div className="v-request v-conversation v-multi-turn" style={{ '--turn': `${interval}s` } as CSSProperties}>
      <RequestFlow forwardAt={1.1} answerAt={1.9} />
      <div className="v-turn-headings">
        <strong>Chat with Claude</strong>
        <strong>What the LLM receives</strong>
      </div>
      {turns.map(({ question, answer }, i) => {
        const start = i * interval
        return (
          <div className="v-turn" key={question}>
            <div className="v-turn-question v-rise" style={at(start)}>
              <b>Mark</b>
              <div className="v-bubble t-blue">{question}</div>
            </div>
            <div className="v-turn-context t-green v-fade" style={at(start + 1.35)}>
              <div className="v-turn-count">
                <span>LLM context window</span>
                {i === 0 ? '1 message' : `${2 * i + 1} messages`}
              </div>
              {turns.slice(0, i).map((previous) => (
                <div key={previous.question} className="v-turn-history">
                  <div className="v-context-message"><b>Mark</b> {previous.question}</div>
                  <div className="v-context-message"><b>Claude</b> {previous.answer}</div>
                </div>
              ))}
              <div className="v-context-message t-blue"><b>Mark</b> {question}</div>
            </div>
            <div className="v-turn-answer v-rise" style={at(start + 2.65)}>
              <b><img src={claudeLogo} alt="" /> Claude</b>
              <div className="v-bubble t-green">{answer}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Graph ---------- */

export function RelationshipScene({ mode }: { mode: 'basic' | 'temporal' | 'bitemporal' }) {
  return (
    <div className="v-relationship">
      <div className="v-relation-graph" role="img" aria-label="Alice works at Shopify">
        <span className="v-entity t-blue">Alice</span>
        <div className={mode === 'basic' ? 'v-relation-edge' : 'v-relation-edge is-selected'}>WORKS_AT</div>
        <span className="v-entity t-green">Shopify</span>
      </div>
      {mode !== 'basic' && (
        <div className="v-relation-detail t-yellow v-context-zoom" style={at(0)}>
          <div className="v-relation-heading">
            <strong><ZoomIcon />WORKS_AT</strong>
            <span>Fact · no longer current</span>
          </div>
          <h4>Fact</h4>
          <p>Alice works at Shopify.</p>
          <h4>Event time</h4>
          <dl>
            <div><dt>valid_at</dt><dd>Sep 14, 2024</dd></div>
            <div><dt>invalid_at</dt><dd>May 13, 2025</dd></div>
          </dl>
          {mode === 'bitemporal' && (
            <>
              <h4>System time</h4>
              <dl>
                <div><dt>created_at</dt><dd>Sep 15, 2024</dd></div>
                <div><dt>expired_at</dt><dd>May 14, 2025</dd></div>
              </dl>
            </>
          )}
        </div>
      )}
    </div>
  )
}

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

/* ---------- Vector embeddings and search ---------- */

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

// Illustrative three-dimensional embeddings, projected along the same axes as the plot.
const embeddings = [
  { message: 'Ivy works at Google.', vector: [0.78, 0.12, 0.92], tone: 'blue' },
  { message: 'Google employs Ivy.', vector: [0.63, 0.18, 0.72], tone: 'blue' },
  { message: 'Bob lives in Vancouver.', vector: [0.11, 0.82, 0.54], tone: 'yellow' },
] as const

export function VectorMemoryScene() {
  return (
    <div className="v-embeddings">
      <div>
        <strong>Message → Vector embedding</strong>
        {embeddings.map(({ message, vector, tone }, i) => (
          <div className={`v-embedding-row t-${tone}`} key={message}>
            <b>{i + 1}</b>
            <div>
              {message}
              <div className="v-embedding-values v-fade" style={at(i * 1.1)}>
                [{vector.join(', ')}]
              </div>
            </div>
          </div>
        ))}
      </div>
      <div>
        <strong>Stored vectors</strong>
        <svg className="v-svg" viewBox="0 0 310 280" role="img" aria-label="The first two messages about Ivy’s job are close together. The third, about Bob’s location, is farther away.">
          <EmbeddingPlot x={155} y={134} />
          {embeddings.map(({ message, vector: [left, right, up], tone }, i) => {
            const x = 155 + left * AXES.left[0] + right * AXES.right[0]
            const y = 134 + left * AXES.left[1] + right * AXES.right[1] + up * AXES.up[1]
            return (
              <g key={message} className={`v-pop t-${tone}`} style={at(i * 1.1 + 0.5)}>
                <circle cx={x} cy={y} r={11} className="v-shape" />
                <text x={x} y={y + 4.5} textAnchor="middle" className="v-text v-small">{i + 1}</text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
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

/* ---------- Multi-hop retrieval ---------- */

const hops = [
  {
    instruction: 'The first search looks for facts related to the user’s question.',
    input: 'Where does Ivy’s manager live?',
    result: 'Ivy reports to Bob.',
    tone: 'blue',
  },
  {
    instruction: 'The LLM identifies Ivy’s manager, but his location is still missing.',
    input: '“Ivy reports to Bob.” Who is Ivy’s manager?',
    result: 'Bob',
    tone: 'purple',
  },
  {
    instruction: 'The LLM uses the manager’s name to generate a follow-up question.',
    input: 'Rewrite “Where does Ivy’s manager live?” using the name Bob.',
    result: 'Where does Bob live?',
    tone: 'purple',
  },
  {
    instruction: 'The follow-up question guides the next search. If the answer is still incomplete, steps 2 to 4 repeat.',
    input: 'Where does Bob live?',
    result: 'Bob lives in Vancouver.',
    tone: 'yellow',
  },
  {
    instruction: 'The LLM now knows who Ivy’s manager is and where he lives, so the loop stops.',
    input: 'Where does Ivy’s manager live?',
    result: 'Ivy’s manager lives in Vancouver.',
    tone: 'green',
  },
]

export function MultiHopScene() {
  const [step, setStep] = useState(0)
  const searches = [
    { queryX: 99, queryY: 120, x: 65, y: 78, fact: hops[0] },
    { queryX: 207, queryY: 100, x: 245, y: 137, fact: hops[3] },
  ]
  return (
    <div className="v-hops">
      <div className="v-hop-controls" role="group" aria-label="Multi-hop retrieval steps">
        <button type="button" aria-label="Previous step" disabled={step === 0} onClick={() => setStep(step - 1)}>
          ← <span>Previous</span>
        </button>
        {hops.map(({ instruction }, i) => (
          <button
            type="button"
            key={instruction}
            aria-label={`Step ${i + 1}`}
            aria-current={step === i ? 'step' : undefined}
            onClick={() => setStep(i)}
          >
            {i + 1}
          </button>
        ))}
        <button type="button" aria-label="Next step" disabled={step === hops.length - 1} onClick={() => setStep(step + 1)}>
          <span>Next</span> →
        </button>
      </div>
      <div className="v-hop-body">
        <div className="v-hop-steps" aria-live="polite" aria-atomic="true">
          {hops.map(({ instruction, input, result, tone }, i) => (
            <div key={instruction} className={`t-${tone}`} aria-hidden={step !== i}>
              <div className="v-fact-meta">Step {i + 1} of {hops.length}</div>
              <strong>{instruction}</strong>
              <div className="v-hop-input">{input}</div>
              <div aria-hidden="true">↓</div>
              <div className="v-hop-result">{result}</div>
            </div>
          ))}
        </div>
        <div className="v-hop-plot">
          <div className="v-fact-meta">Vector store</div>
          <svg viewBox="0 0 310 280" className="v-svg" role="img" aria-label={step < 3 ? hops[0].result : hops[0].result + ' ' + hops[3].result}>
            <EmbeddingPlot x={155} y={134} />
            {searches.map(({ queryX, queryY, x, y, fact }, i) => (
              <g key={fact.result} className={`t-${fact.tone}`}>
                {(i === 0 || step >= 2) && <rect x={queryX - 6} y={queryY - 6} width={12} height={12} rx={3} className="v-query" />}
                {(i === 0 || step >= 3) && (
                  <>
                    <line x1={queryX} y1={queryY} x2={x} y2={y} className="v-edge" />
                    <circle cx={x} cy={y} r={7} className="v-shape" />
                    <text x={i === 0 ? 5 : 305} y={i === 0 ? y - 16 : y + 25} textAnchor={i === 0 ? 'start' : 'end'} className="v-text v-small v-halo">
                      {i === 0 && step === 1 ? <>Ivy reports to <tspan fontWeight="700">Bob</tspan>.</> : fact.result}
                    </text>
                  </>
                )}
              </g>
            ))}
          </svg>
          <div className="v-hop-key"><span>Query</span><span>Retrieved fact</span></div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Temporal and relational reasoning ---------- */

export function TemporalReasoningScene() {
  const retirement = 'Jun 1, 2025'
  return (
    <div className="v-reasoning">
      <div className="v-fact-meta">Temporal reasoning</div>
      Ivy retires from Google on {retirement}.
      <div className="v-reasoning-graph" role="img" aria-label={`Ivy retires from Google on ${retirement}. The new RETIRED_FROM fact ends the validity of WORKS_AT on the same date.`}>
        <span className="v-entity t-blue">Ivy</span>
        <div className="v-employment">
          <div className="v-relation-edge t-pink">
            <span>
              WORKS_AT
              <svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 2H100" pathLength={1} className="v-strike v-draw" style={at(2)} />
              </svg>
            </span>
            <div className="v-employment-date v-fade" style={at(2.6)}>invalid_at<br />{retirement}</div>
          </div>
          <div className="v-relation-edge t-green v-fade" style={at(0.8)}>
            RETIRED_FROM
            <div className="v-employment-date">valid_at<br />{retirement}</div>
          </div>
        </div>
        <span className="v-entity t-yellow">Google</span>
      </div>
    </div>
  )
}

export function RelationalReasoningScene() {
  return (
    <div className="v-reasoning">
      <div className="v-fact-meta">Relational reasoning</div>
      Where does Ivy’s manager live?
      <div className="v-reasoning-graph v-manager" role="img" aria-label="Ivy reports to Bob, who lives in Vancouver.">
        <span className="v-entity t-blue">Ivy</span>
        <div className="v-relation-edge v-fade" style={at(0.6)}>REPORTS_TO</div>
        <span className="v-entity t-purple v-pop" style={at(1.2)}>Bob</span>
        <div className="v-relation-edge v-fade" style={at(1.8)}>LIVES_IN</div>
        <span className="v-entity t-green v-pop" style={at(2.4)}>Vancouver</span>
      </div>
    </div>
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

/* ---------- Original messages with validity windows ---------- */

interface DatedMessage {
  text: string
  date: string
}

export function FactScene({ message }: { message: DatedMessage }) {
  return (
    <div className="v-facts">
      <div className="v-fact-record t-green">
        <div className="v-fact-meta">Stored message</div>
        <b>Alice:</b> “{message.text}”
        <div className="v-fact-date">
          <span>valid_at</span> {message.date}
        </div>
      </div>
    </div>
  )
}

export function ContradictionScene({ earlier, incoming }: { earlier: DatedMessage; incoming: DatedMessage }) {
  const matchAt = 1.85
  const contradictionAt = matchAt + 1.4
  return (
    <div className="v-facts">
      <div className="v-fact-search">
        <svg className="v-svg" viewBox="0 0 310 280" role="img" aria-label="The new message, point 2, is close to the earlier message, point 1, in vector space.">
          <EmbeddingPlot x={155} y={134} />
          <circle cx={112} cy={106} r={58} className="v-similarity-search t-blue" style={at(1)} />
          <line x1={112} y1={106} x2={74} y2={78} pathLength={1} className="v-edge v-draw" style={at(matchAt)} />
          <g className="t-blue v-fade" style={at(matchAt + 0.45)}>
            <circle cx={74} cy={78} r={16} fill="none" stroke="var(--stroke)" strokeWidth={1.5} />
            <text x={93} y={54} textAnchor="middle" className="v-text v-small v-halo">Similarity match</text>
          </g>
          <g className="t-pink">
            <circle cx={74} cy={78} r={12} className="v-shape" />
            <text x={74} y={83} textAnchor="middle" className="v-text v-small">1</text>
          </g>
          <g className="t-blue v-pop" style={at(0.6)}>
            <circle cx={112} cy={106} r={12} className="v-shape" />
            <text x={112} y={111} textAnchor="middle" className="v-text v-small">2</text>
          </g>
        </svg>
        <div className="v-fact-messages">
          <div className="v-fact-record t-pink">
            <div className="v-embedding-row v-fact-meta">
              <b>1</b> Earlier message
              <svg className="v-fact-cross v-fade" style={at(contradictionAt)} viewBox="0 0 24 24" role="img" aria-label="Contradicted by message 2">
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </div>
            <strong>Alice:</strong> “{earlier.text}”
            <div className="v-fact-date t-green">
              <span>valid_at</span> {earlier.date}
            </div>
            <div className="v-fact-date v-rise" style={at(contradictionAt + 0.75)}>
              <span>invalid_at</span> {incoming.date}
            </div>
          </div>
          <div className="v-fact-record t-blue v-fade" style={at(0)}>
            <div className="v-embedding-row v-fact-meta">
              <b>2</b> New message
            </div>
            <strong>Alice:</strong> “{incoming.text}”
            <div className="v-fact-date t-green">
              <span>valid_at</span> {incoming.date}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
