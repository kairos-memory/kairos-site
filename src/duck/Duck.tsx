/**
 * The roaming Kairos duck, drawn in SVG so it can walk, jump and fly. It follows the logo kit's
 * mascot: a round yellow head with a tuft, a small body, plain dot eyes, a flat amber bill and thin
 * black linework (colours from the kit's tokens.css).
 */
import type { ReactNode } from 'react'

export type DuckPose = 'stand' | 'walk' | 'jump' | 'fly' | 'peek'

const INK = '#111111'
const BODY = '#ffda68'
const BILL = '#f6bd16'
const FEET = '#f9c93f'

type Eyes = 'open' | 'up' | 'side'

interface FigureProps {
  wingL?: number
  wingR?: number
  eyes?: Eyes
  feet?: 'stand' | 'walk' | 'tuck' | 'stretch'
  flap?: boolean
  bob?: boolean
}

function Wing({ side, angle, flap }: { side: 'l' | 'r'; angle: number; flap?: boolean }) {
  const x = side === 'l' ? 30 : 90
  const s = side === 'l' ? -1 : 1
  const cls = ['duck-wing', `duck-wing-${side}`, flap ? 'is-flapping' : ''].join(' ')
  return (
    <g className={cls} style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${x}px 84px`, transformBox: 'view-box' }}>
      <path
        d={`M${x} 82 c${s * 9} 4 ${s * 11} 20 ${s * 4} 30 c${-s * 6} 3 ${-s * 11} -6 ${-s * 10} -16 c0 -7 ${s * 2} -12 ${s * 6} -14z`}
        fill={BODY}
        stroke={INK}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
    </g>
  )
}

function Figure({ wingL = 18, wingR = -18, eyes = 'open', feet = 'stand', flap = false, bob = false }: FigureProps) {
  const footY = feet === 'tuck' ? 118 : feet === 'stretch' ? 132 : 127
  const eyeY = eyes === 'up' ? 50 : 54
  /** Eyes (and bill) glance toward the duck's right; mirror the duck to glance left. */
  const dx = eyes === 'side' ? 4 : 0
  return (
    <g className={bob ? 'duck-bob' : undefined}>
      {/* feet behind the body bottom edge */}
      <g className={feet === 'walk' ? 'duck-foot duck-foot-a' : undefined}>
        <ellipse cx={44} cy={footY} rx={12} ry={7} fill={FEET} stroke={INK} strokeWidth={2.6} />
      </g>
      <g className={feet === 'walk' ? 'duck-foot duck-foot-b' : undefined}>
        <ellipse cx={76} cy={footY} rx={12} ry={7} fill={FEET} stroke={INK} strokeWidth={2.6} />
      </g>
      {/* tuft: a soft bump with two notches, left of centre like the kit's duck */}
      <path d="M38 28 q-3 -18 10 -19 q4 6 9 1 q5 6 10 2 q6 7 1 16" fill={BODY} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      {/* outline pass, then fill pass so head and body read as one shape */}
      <g stroke={INK} strokeWidth={5.2}>
        <circle cx={60} cy={52} r={34} />
        <ellipse cx={60} cy={97} rx={33} ry={26} />
      </g>
      <g fill={BODY}>
        <circle cx={60} cy={52} r={34} />
        <ellipse cx={60} cy={97} rx={33} ry={26} />
      </g>
      <circle cx={42 + dx} cy={eyeY} r={3.6} fill={INK} />
      <circle cx={80 + dx} cy={eyeY - 2} r={3.6} fill={INK} />
      {/* bill: a flat, slightly tilted oval below and between the eyes */}
      <path
        d={`M${53 + dx} ${eyeY + 10} q9 -6 18 -4 q4 2 1 6 q-9 5 -17 3 q-4 -2 -2 -5z`}
        fill={BILL}
        stroke={INK}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <Wing side="l" angle={wingL} flap={flap} />
      <Wing side="r" angle={wingR} flap={flap} />
    </g>
  )
}

const POSES: Record<DuckPose, { viewBox: string; body: ReactNode }> = {
  stand: { viewBox: '-4 0 128 140', body: <Figure /> },
  walk: { viewBox: '-4 0 128 140', body: <Figure feet="walk" bob wingL={24} wingR={-24} /> },
  jump: { viewBox: '-20 0 160 140', body: <Figure feet="stretch" wingL={70} wingR={-70} eyes="up" /> },
  fly: { viewBox: '-30 0 180 140', body: <Figure feet="tuck" flap wingL={90} wingR={-90} /> },
  /** Hiding behind the hero's K (site.css .hero-hider). */
  peek: { viewBox: '-4 0 128 140', body: <Figure eyes="side" wingL={60} wingR={-60} /> },
}

/** A standing duck is 140 viewBox units tall; every pose is drawn at that same scale. */
const DUCK_UNITS = 140

/** Every pose renders at one scale, set by `--duck-size` (the height of a standing duck, in duck.css). */
export function Duck({ pose = 'stand' }: { pose?: DuckPose }) {
  const unit = `var(--duck-size) / ${DUCK_UNITS}`
  const { viewBox, body } = POSES[pose]
  const [, , w, h] = viewBox.split(' ').map(Number)
  return (
    <svg
      viewBox={viewBox}
      style={{ width: `calc(${unit} * ${w})`, height: `calc(${unit} * ${h})` }}
      className={`duck duck-pose-${pose}`}
      aria-hidden
      overflow="visible"
    >
      {body}
    </svg>
  )
}
