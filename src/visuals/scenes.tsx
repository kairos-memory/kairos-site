/**
 * The case study's diagrams, after the explainers on samwho.dev: soft shapes in a few pastel tones that build
 * themselves up step by step. Each scene is drawn complete; hovering (or focusing, or tapping) its figure replays the
 * build (visuals.css). An element's start time is its --d, set with at().
 */
import type { CSSProperties, ReactNode } from 'react'

export type Tone = 'blue' | 'pink' | 'yellow' | 'green' | 'purple' | 'grey'

/** When an element starts to appear, in seconds after the hover begins. */
export const at = (seconds: number) => ({ '--d': `${seconds}s` }) as CSSProperties

/* ---------- Chat ---------- */

export type ChatLine =
  | { who: string; side: 'user' | 'ai'; text: string; at: number; ghost?: boolean }
  | { divider: string; at: number }

/** A conversation, one bubble at a time. Ghost bubbles are history sent along with the request. */
export function ChatScene({ lines, chip }: { lines: ChatLine[]; chip?: { text: string; at: number } }) {
  return (
    <div className="v-chat">
      {lines.map((line, i) =>
        'divider' in line ? (
          <p key={i} className="v-chat-divider v-fade" style={at(line.at)}>
            {line.divider}
          </p>
        ) : (
          <div
            key={i}
            className={`v-bubble is-${line.side}${line.ghost ? ' is-ghost' : ''} v-rise`}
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

/** Entities as rounded boxes and facts as labelled curves between them; steps list the episodes as they arrive. */
export function GraphScene({
  nodes,
  edges,
  steps = [],
  height = 280,
  viewBox = `0 0 640 ${height}`,
  stampOffset = 26,
}: {
  nodes: GNode[]
  edges: GEdge[]
  steps?: { text: string; at: number }[]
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
        <text key={s.text} x={20} y={28 + i * 20} className="v-label v-step v-fade" style={at(s.at)}>
          {s.text}
        </text>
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
          <g key={n.id} className={`v-pop t-${n.tone}`} style={at(n.at ?? i * 0.25)}>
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
 * Stored vectors as dots; the query is embedded among them and the nearest are pulled out in rank order.
 * The answer, if any, closes the scene at the top right.
 */
export function VectorScene({
  points,
  query,
  hits,
  answer,
  labelSide = 'right',
}: {
  points: VPoint[]
  query: { x: number; y: number; label: string }
  hits: number[]
  answer?: { text: string; tone: Tone }
  /** Labels left of their dots keep the query's lines (drawn to the right) clear of them. */
  labelSide?: 'left' | 'right'
}) {
  const lx = (x: number) => (labelSide === 'right' ? x + 14 : x - 14)
  const anchor = labelSide === 'right' ? 'start' : 'end'
  const queryAt = 0.4 + points.length * 0.06 + 0.3
  const hitAt = (rank: number) => queryAt + 0.7 + rank * 0.45
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      <Axes />
      {hits.map((p, rank) => (
        <g key={p}>
          <line
            x1={query.x}
            y1={query.y}
            x2={points[p].x}
            y2={points[p].y}
            pathLength={1}
            className="v-link v-draw"
            style={at(hitAt(rank))}
          />
          <g className="v-pop" style={at(hitAt(rank) + 0.25)}>
            <circle cx={query.x + (points[p].x - query.x) * 0.62} cy={query.y + (points[p].y - query.y) * 0.62} r={9} className="v-rank" />
            <text
              x={query.x + (points[p].x - query.x) * 0.62}
              y={query.y + (points[p].y - query.y) * 0.62 + 4}
              textAnchor="middle"
              className="v-label v-rank-text"
            >
              {rank + 1}
            </text>
          </g>
        </g>
      ))}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={p.label ? 8 : 6} className={`v-dot t-${p.tone} v-pop`} style={at(0.2 + i * 0.06)} />
          {p.label && (
            <text x={lx(p.x)} y={p.y + 4} textAnchor={anchor} className="v-text v-small v-fade" style={at(0.3 + i * 0.06)}>
              {p.label}
            </text>
          )}
          {p.sub && (
            <text x={lx(p.x)} y={p.y + 19} textAnchor={anchor} className={`v-label t-${p.subTone ?? 'grey'} v-stamp v-fade`} style={at(hitAt(hits.length))}>
              {p.sub}
            </text>
          )}
        </g>
      ))}
      <circle cx={query.x} cy={query.y} r={10} className="v-pulse" style={at(queryAt)} />
      <g className="v-pop" style={at(queryAt)}>
        <rect x={query.x - 7} y={query.y - 7} width={14} height={14} rx={3} className="v-query" />
      </g>
      <text x={query.x} y={query.y + 30} textAnchor="middle" className="v-text v-small v-query-text v-fade" style={at(queryAt)}>
        {query.label}
      </text>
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

/** The two ways vector search alone goes wrong, side by side. */
export function FailureScene() {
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
      <g className="v-pop" style={at(0.2)}>
        <rect x={153} y={183} width={14} height={14} rx={3} className="v-query" />
      </g>
      <text x={160} y={222} textAnchor="middle" className="v-text v-small v-query-text v-fade" style={at(0.2)}>
        “Where does Ivy work?”
      </text>
      {[
        { x: 85, y: 85, text: 'Ivy works at Google' },
        { x: 235, y: 85, text: 'Ivy works at Shopify' },
      ].map((p, i) => (
        <g key={p.text}>
          <line x1={160} y1={190} x2={p.x} y2={p.y} pathLength={1} className="v-link v-draw" style={at(0.7 + i * 0.3)} />
          <circle cx={p.x} cy={p.y} r={8} className="v-dot t-blue v-pop" style={at(0.5 + i * 0.3)} />
          <text x={p.x} y={p.y - 16} textAnchor="middle" className="v-text v-small v-fade" style={at(0.5 + i * 0.3)}>
            {p.text}
          </text>
        </g>
      ))}
      <text x={160} y={252} textAnchor="middle" className="v-label t-pink v-stamp v-fade" style={at(1.6)}>
        equally similar · which is current?
      </text>

      {/* Right: the linked fact is not similar to the query, so it is never found. */}
      <g className="v-pop" style={at(1.9)}>
        <rect x={413} y={183} width={14} height={14} rx={3} className="v-query" />
      </g>
      <text x={420} y={222} textAnchor="middle" className="v-text v-small v-query-text v-fade" style={at(1.9)}>
        “Where does Ivy’s manager live?”
      </text>
      <line x1={420} y1={190} x2={395} y2={85} pathLength={1} className="v-link v-draw" style={at(2.4)} />
      <circle cx={395} cy={85} r={8} className="v-dot t-blue v-pop" style={at(2.2)} />
      <text x={395} y={69} textAnchor="middle" className="v-text v-small v-fade" style={at(2.2)}>
        Ivy reports to Bob
      </text>
      <line x1={420} y1={190} x2={575} y2={110} pathLength={1} className="v-link is-missed v-draw" style={at(2.8)} />
      <circle cx={575} cy={110} r={8} className="v-dot t-purple v-pop" style={at(2.5)} />
      <text x={630} y={94} textAnchor="end" className="v-text v-small v-fade" style={at(2.5)}>
        Bob lives in Vancouver
      </text>
      <text x={555} y={172} textAnchor="middle" className="v-label t-pink v-stamp v-fade" style={at(3.2)}>
        ✕ never retrieved
      </text>
    </svg>
  )
}

/* ---------- Scenes drawn once ---------- */

/** Three engineers, each with an agent, and project knowledge scattered among them. */
export function TeamScene() {
  const people = [
    { name: 'Mark', x: 110, tone: 'blue' as Tone, scraps: ['chat history', 'meeting notes'] },
    { name: 'Ivy', x: 320, tone: 'pink' as Tone, scraps: ['chat history', 'Linear issue'] },
    { name: 'Alex', x: 530, tone: 'green' as Tone, scraps: ['chat history', 'GitHub PR'] },
  ]
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      {people.map((p, i) => (
        <g key={p.name}>
          <line x1={p.x} y1={72} x2={p.x} y2={132} pathLength={1} className="v-link v-draw" style={at(0.5 + i * 0.2)} />
          <g className={`v-pop t-${p.tone}`} style={at(i * 0.2)}>
            <circle cx={p.x} cy={50} r={22} className="v-shape" />
            <text x={p.x} y={56} textAnchor="middle" className="v-text">
              {p.name[0]}
            </text>
          </g>
          <text x={p.x + 30} y={44} className="v-text v-small v-fade" style={at(i * 0.2)}>
            {p.name}
          </text>
          <g className={`v-pop t-${p.tone}`} style={at(0.8 + i * 0.2)}>
            <rect x={p.x - 38} y={132} width={76} height={34} rx={6} className="v-shape" />
            <text x={p.x} y={154} textAnchor="middle" className="v-label">
              agent
            </text>
          </g>
          {p.scraps.map((s, k) => (
            <g key={s} className="v-pop t-grey" style={at(1.4 + i * 0.2 + k * 0.15)}>
              <rect x={p.x - 62 + k * 18} y={196 + k * 34} width={s.length * 7 + 18} height={24} rx={4} className="v-shape" />
              <text x={p.x - 53 + k * 18} y={212 + k * 34} className="v-label">
                {s}
              </text>
            </g>
          ))}
        </g>
      ))}
      {[215, 425].map((x, i) => (
        <g key={x} className="v-fade" style={at(2.4 + i * 0.3)}>
          <line x1={x - 60} y1={149} x2={x + 60} y2={149} className="v-link is-missed" />
          <circle cx={x} cy={149} r={11} className="v-cross" />
          <text x={x} y={153} textAnchor="middle" className="v-label t-pink v-stamp">
            ✕
          </text>
        </g>
      ))}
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
            className={`v-bar t-${i >= 13 ? 'pink' : middle ? 'grey' : 'blue'} v-rise`}
            style={at(0.1 + i * 0.12)}
          />
        )
      })}
      <path
        d="M30 165 h-8 v-75 h8"
        pathLength={1}
        className="v-link v-draw"
        style={at(2.3)}
      />
      <text x={18} y={130} textAnchor="end" className="v-label t-pink v-stamp v-fade" style={at(2.5)}>
        lost
      </text>
      <text x={380} y={84} className="v-label v-heading v-fade" style={at(0.2)}>
        TOKENS PER REQUEST
      </text>
      <rect x={380} y={94} width={220} height={14} rx={7} className="v-track" />
      <rect x={380} y={94} width={220} height={14} rx={7} className="v-meter v-grow" style={at(0.2)} />
      {['token cost ↑', 'response quality ↓', 'lost in the middle'].map((t, i) => (
        <g key={t} className="v-pop t-pink" style={at(2.4 + i * 0.35)}>
          <rect x={380} y={136 + i * 40} width={t.length * 8 + 26} height={28} rx={14} className="v-shape" />
          <text x={393} y={154 + i * 40} className="v-text v-small">
            {t}
          </text>
        </g>
      ))}
    </svg>
  )
}

/** Episodes flow in from where the team works; context flows out to each agent. */
export function ArchScene() {
  const sources = ['agent chats', 'meeting notes', 'Linear', 'GitHub']
  const agents = ["Mark's agent", "Ivy's agent", "Alex's agent"]
  const inPaths = sources.map((_, i) => `M150 ${58 + i * 60} C190 ${58 + i * 60} 190 150 236 150`)
  const outPaths = agents.map((_, i) => `M404 150 C450 150 450 ${80 + i * 70} 486 ${80 + i * 70}`)
  return (
    <svg viewBox="0 0 640 280" className="v-svg" role="img">
      {[...inPaths, ...outPaths].map((d, i) => (
        <g key={d}>
          <path d={d} pathLength={1} className="v-link v-draw" style={at(0.6 + i * 0.12)} />
          <circle r={4} className={`v-flow t-${i < inPaths.length ? 'yellow' : 'green'}`} style={{ offsetPath: `path('${d}')`, ...at(1.6 + i * 0.27) }} />
        </g>
      ))}
      {sources.map((s, i) => (
        <g key={s} className="v-pop t-grey" style={at(i * 0.12)}>
          <rect x={20} y={40 + i * 60} width={130} height={36} rx={6} className="v-shape" />
          <text x={85} y={63 + i * 60} textAnchor="middle" className="v-label">
            {s}
          </text>
        </g>
      ))}
      <text x={193} y={30} textAnchor="middle" className="v-label v-stamp v-fade" style={at(1)}>
        episodes
      </text>
      <text x={445} y={30} textAnchor="middle" className="v-label v-stamp v-fade" style={at(1.4)}>
        context
      </text>
      <g className="v-pop t-yellow" style={at(0.3)}>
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
      ].map((b, i) => (
        <g key={b.label} className={`v-pop t-${b.tone}`} style={at(0.6 + i * 0.15)}>
          <rect x={b.x} y={b.y} width={b.w} height={40} rx={6} className="v-shape" />
          <text x={b.x + b.w / 2} y={b.y + 25} textAnchor="middle" className="v-label">
            {b.label}
          </text>
        </g>
      ))}
      {agents.map((a, i) => (
        <g key={a} className="v-pop t-green" style={at(1 + i * 0.12)}>
          <rect x={486} y={62 + i * 70} width={134} height={36} rx={6} className="v-shape" />
          <text x={553} y={85 + i * 70} textAnchor="middle" className="v-label">
            {a}
          </text>
        </g>
      ))}
    </svg>
  )
}

/** A box with a title and an optional second line, popping in at `d` seconds. */
function Box({ x, y, w, h, tone, title, sub, d }: { x: number; y: number; w: number; h: number; tone: Tone; title: string; sub?: string; d: number }) {
  return (
    <g className={`v-pop t-${tone}`} style={at(d)}>
      <rect x={x} y={y} width={w} height={h} rx={6} className="v-shape" />
      <text x={x + 10} y={sub ? y + h / 2 - 3 : y + h / 2 + 4} className="v-label">
        {title}
      </text>
      {sub && (
        <text x={x + 10} y={y + h / 2 + 11} className="v-label v-stamp">
          {sub}
        </text>
      )}
    </g>
  )
}

/** The AWS deployment: one EC2 instance running the Compose stack inside the customer's own account. */
export function AwsScene() {
  const links = [
    { d: 'M320 44 L320 128', dashed: false },
    { d: 'M117 158 L117 184', dashed: false },
    { d: 'M419 158 L419 172', dashed: false },
    { d: 'M192 201 L240 201', dashed: false },
    { d: 'M295 222 L295 236', dashed: false },
    { d: 'M419 222 L419 236', dashed: false },
    { d: 'M543 222 L543 236', dashed: false },
    { d: 'M118 280 L118 296', dashed: true },
    { d: 'M320 280 L320 296', dashed: true },
    { d: 'M522 280 L522 296', dashed: true },
    { d: 'M171 370 L171 388', dashed: true },
    { d: 'M469 370 L469 388', dashed: true },
  ]
  return (
    <svg viewBox="0 0 640 432" className="v-svg" role="img">
      <rect x={10} y={70} width={620} height={300} rx={10} className="v-frame v-fade" style={at(0.2)} />
      <text x={24} y={88} className="v-label v-fade" style={at(0.2)}>
        Customer AWS account
      </text>
      <g className="v-pop t-yellow" style={at(0.4)}>
        <rect x={26} y={100} width={588} height={180} rx={8} className="v-shape is-frame" />
      </g>
      <text x={40} y={119} className="v-label v-fade" style={at(0.4)}>
        EC2 · Ubuntu · Docker Compose
      </text>
      {links.map((l, i) => (
        <path
          key={l.d}
          d={l.d}
          pathLength={1}
          className={l.dashed ? 'v-link v-draw is-dashed' : 'v-link v-draw'}
          style={at(1.2 + i * 0.08)}
        />
      ))}
      <circle r={4} className="v-flow t-blue" style={{ offsetPath: "path('M320 44 L320 128')", ...at(2.2) }} />
      <text x={330} y={60} className="v-label v-stamp v-fade" style={at(1.3)}>
        HTTPS :443
      </text>
      <text x={124} y={175} className="v-label v-stamp v-fade" style={at(1.4)}>
        /mcp
      </text>
      <text x={203} y={196} className="v-label v-stamp v-fade" style={at(1.5)}>
        SDK
      </text>
      <Box x={170} y={10} w={300} h={34} tone="blue" title="External clients" sub="MCP agents · HTTP/SDK · browser" d={0} />
      <Box x={42} y={128} w={556} h={30} tone="grey" title="Caddy · TLS proxy" d={0.6} />
      <Box x={42} y={184} w={150} h={34} tone="purple" title="MCP server" d={0.75} />
      <Box x={240} y={172} w={358} h={50} tone="yellow" title="Kairos API · FastAPI · Dashboard" sub="Graphiti runs in process" d={0.9} />
      <Box x={240} y={236} w={110} h={30} tone="blue" title="Postgres" d={1.05} />
      <Box x={364} y={236} w={110} h={30} tone="green" title="Neo4j" d={1.15} />
      <Box x={488} y={236} w={110} h={30} tone="pink" title="TEI · BGE" d={1.25} />
      <Box x={26} y={296} w={184} h={40} tone="grey" title="SSM Parameter Store" sub="boot-time secrets" d={1.5} />
      <Box x={228} y={296} w={184} h={40} tone="grey" title="SSM Session Manager" sub="operator access" d={1.6} />
      <Box x={430} y={296} w={184} h={40} tone="grey" title="Encrypted EBS" sub="data and TLS certificates" d={1.7} />
      <Box x={26} y={388} w={290} h={34} tone="grey" title="GitHub repository" sub="boot fetches and builds a git ref" d={1.9} />
      <Box x={324} y={388} w={290} h={34} tone="purple" title="OpenAI" sub="model calls over HTTPS" d={2} />
    </svg>
  )
}

/** The source text of one episode, with the entities in it marked one after another. */
export function EpisodeScene({ source, parts }: { source: string; parts: (string | { mark: string; tone: Tone })[] }) {
  let n = 0
  return (
    <div className="v-card">
      <p className="v-card-meta v-fade" style={at(0)}>
        Episode · {source}
      </p>
      <p className="v-card-text v-rise" style={at(0.2)}>
        {parts.map((p, i): ReactNode =>
          typeof p === 'string' ? (
            p
          ) : (
            <mark key={i} className={`v-mark t-${p.tone}`} style={at(0.9 + n++ * 0.45)}>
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
