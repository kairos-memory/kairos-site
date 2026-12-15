/**
 * The benchmarking charts: bars for latency and cost, and scatters of accuracy against context size. Kairos is drawn in
 * yellow, every other system in grey. Numbers come from the team's write-up (kairos-memory/kairos-write-up).
 */
import type { CSSProperties } from 'react'

import { at } from './scenes'

export interface Bar {
  label: string
  value: number
  /** Kairos's own row. */
  ours?: boolean
  /** An earlier Kairos result, shown greyed out. */
  dim?: boolean
}

/** Horizontal bars from zero to `max`, each growing in turn, with its value at the end. */
export function BarsScene({ rows, max, format }: { rows: Bar[]; max: number; format: (v: number) => string }) {
  return (
    <div className="v-bars">
      {rows.map((r, i) => (
        <div key={r.label} className={['v-bars-row', r.ours ? 'is-ours' : '', r.dim ? 'is-dim' : ''].join(' ')}>
          <span className="v-bars-label v-fade" style={at(i * 0.15)}>
            {r.label}
          </span>
          <span className="v-bars-track">
            <span
              className={`v-bars-bar v-grow ${r.ours ? 't-yellow' : 't-grey'}`}
              style={{ ...at(0.2 + i * 0.15), width: `${(r.value / max) * 100}%` } as CSSProperties}
            />
          </span>
          <span className="v-bars-value v-fade" style={at(0.9 + i * 0.15)}>
            {format(r.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

export interface Point {
  /** The system, optionally followed by ", <model>". */
  label: string
  /** Context tokens. */
  x: number
  /** Accuracy, in percent. */
  y: number
  ours?: boolean
  /** Where the label sits beside the point; right by default. */
  side?: 'right' | 'left'
  /** The token count as written, when it is an estimate. */
  tokens?: string
}

const W = 640
const H = 340
const L = 48
const R = 24
const T = 16
const B = 44
const X_MIN = 1000
const X_MAX = 6000
const Y_MIN = 65
const Y_MAX = 100
const x = (v: number) => L + ((v - X_MIN) / (X_MAX - X_MIN)) * (W - L - R)
const y = (v: number) => T + (1 - (v - Y_MIN) / (Y_MAX - Y_MIN)) * (H - T - B)

/** Accuracy against context tokens, 1k to 6k tokens and 65% to 100%. Up and to the left is better. */
export function ScatterScene({ points, label }: { points: Point[]; label: string }) {
  return (
    <div className="v-scatter">
      <svg viewBox={`0 0 ${W} ${H}`} className="v-svg" role="img" aria-label={label}>
        {[70, 80, 90, 100].map((t) => (
          <g key={t}>
            <line className="v-scatter-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
            <text className="v-scatter-tick" x={L - 8} y={y(t) + 4} textAnchor="end">
              {t}%
            </text>
          </g>
        ))}
        {[1000, 2000, 3000, 4000, 5000, 6000].map((t) => (
          <text key={t} className="v-scatter-tick" x={x(t)} y={H - B + 18} textAnchor="middle">
            {t / 1000}k
          </text>
        ))}
        <text className="v-scatter-axis" x={(L + W - R) / 2} y={H - 6} textAnchor="middle">
          Context tokens
        </text>
        <text className="v-scatter-axis" x={L + 10} y={T + 16}>
          ↖ Better
        </text>
        {points.map((p, i) => {
          const cx = x(p.x)
          const cy = y(p.y)
          const left = p.side === 'left'
          const lx = left ? cx - 12 : cx + 12
          const anchor = left ? 'end' : 'start'
          const [name, model] = p.label.split(', ')
          return (
            <g key={p.label} className={p.ours ? 'is-ours' : undefined}>
              <circle
                className={`v-scatter-dot v-pop ${p.ours ? 't-yellow' : 't-grey'}`}
                style={at(0.2 + i * 0.25)}
                cx={cx}
                cy={cy}
                r={p.ours ? 7 : 5.5}
              />
              <g className="v-fade" style={at(0.4 + i * 0.25)}>
                <text className="v-scatter-name" x={lx} y={cy - 3} textAnchor={anchor}>
                  {name}
                  {model && <tspan className="v-scatter-model">, {model}</tspan>}
                </text>
                <text className="v-scatter-value" x={lx} y={cy + 12} textAnchor={anchor}>
                  {p.y.toFixed(1)}% · {p.tokens ?? `${(p.x / 1000).toFixed(1)}k tok`}
                </text>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
