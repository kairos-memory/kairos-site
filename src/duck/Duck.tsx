/**
 * The roaming Kairos duck, drawn in SVG so it can walk, jump and fly. It follows the reference duck: a big round
 * head with a tuft on the top left, tilted a little so the right eye sits higher, round dot eyes, a flat amber bill
 * tipped up to the right, a small pear body with both wings hanging at its sides, small webbed feet, and thick black
 * linework. The wings move with each pose; a duckling holding something up raises its right wing to hold it.
 *
 * The shapes are drawn in the reference image's pixels (894 x 1152) and scaled into the duck's 140-unit-tall box.
 * A duckling can carry a prop: a dumbbell, a grill spatula, a volleyball or a cigar.
 */
import type { ReactNode } from 'react'

export type DuckPose = 'stand' | 'walk' | 'jump' | 'fly'
export type DuckProp = 'dumbbell' | 'grill' | 'volleyball' | 'cigar'

const INK = '#111111'
const BODY = '#ffdd6e'
const BILL = '#f7bd45'
const LINE = 22

/** Reference pixels to duck units: the image is 1152 pixels tall and the duck 138 units. */
const SCALE = 0.12
const SHIFT_X = 6
const units = (x: number, y: number) => `${x * SCALE + SHIFT_X}px ${y * SCALE}px`

const HEAD =
  'M250 175 C235 110 260 45 315 42 C360 40 385 75 410 78 C440 80 455 65 480 80 C500 95 505 120 540 130 ' +
  'C700 160 830 280 840 450 C850 600 760 720 600 740 C480 760 380 760 300 740 C150 700 80 580 80 440 ' +
  'C80 330 140 240 250 175 Z'
const BELLY = 'M230 735 C170 800 175 975 280 1020 C380 1062 560 1062 650 1012 C735 962 725 820 672 750 Z'
/** A wing with a rounded tip: its outer edge, from the shoulder round the tip and back to the body. */
const WING_EDGE = 'M228 768 C168 812 126 852 106 880 C88 904 96 930 126 928 C154 926 182 912 205 898'
/** The whole wing, closed along the body, for its fill: the side against the body has no outline. */
const WING = `${WING_EDGE} C214 860 220 812 228 768 Z`
const FOOT =
  'M335 1028 L328 1062 C290 1066 240 1076 214 1098 C244 1114 284 1110 306 1104 C324 1124 362 1124 384 1108 ' +
  'L356 1064 L350 1028 Z'
const BILL_PATH =
  'M400 548 C398 512 448 492 480 482 C512 472 562 480 592 496 C622 512 616 542 590 556 C540 582 470 588 430 582 ' +
  'C405 577 398 562 400 548 Z'
/** Mirror across the body's centre line (x = 450), for the right wing and foot. */
const MIRROR = 'translate(900 0) scale(-1 1)'

/** Props are drawn at twice their first size, grown round the point the duck holds them by. */
const big = (x: number, y: number) => `translate(${x} ${y}) scale(2) translate(${-x} ${-y})`

function Prop({ kind }: { kind: DuckProp | 'spatula' }) {
  switch (kind) {
    // Held up in the raised wing (drawn in the left wing's frame, before mirroring).
    case 'dumbbell':
      return (
        <g transform="translate(96 930) rotate(-30)" stroke={INK} strokeWidth={16} strokeLinejoin="round">
          {/* A short bar with fat, heavy plates on each end. */}
          <rect x={-100} y={-12} width={200} height={24} rx={10} fill="#8d939b" />
          <rect x={-185} y={-120} width={90} height={240} rx={28} fill="#3b3f45" />
          <rect x={95} y={-120} width={90} height={240} rx={28} fill="#3b3f45" />
          <rect x={-210} y={-80} width={30} height={160} rx={12} fill="#3b3f45" />
          <rect x={180} y={-80} width={30} height={160} rx={12} fill="#3b3f45" />
        </g>
      )
    // Under the hanging wing, resting on the ground beside the duck.
    case 'volleyball':
      return (
        <g transform="translate(-10 930) scale(2)" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round">
          <circle r={95} fill="#ffffff" />
          <path d="M-20 -92 C40 -40 45 30 10 92" stroke="#2f6fd6" strokeWidth={14} />
          <path d="M-92 -10 C-30 10 40 0 92 -30" stroke="#f6bd16" strokeWidth={14} />
          <circle r={95} />
        </g>
      )
    // A grill spatula held up in the raised wing by its handle: the handle toward the duck, the blade out beyond the
    // wing tip (along the line from shoulder to tip).
    case 'spatula':
      return (
        <g transform="translate(98 905) rotate(133) translate(-60 0)" stroke={INK} strokeWidth={16} strokeLinejoin="round">
          <rect x={-60} y={-18} width={190} height={36} rx={14} fill="#8a5a2b" />
          <rect x={128} y={-10} width={90} height={20} fill="#c3c8cf" />
          <rect x={214} y={-75} width={170} height={150} rx={18} fill="#c3c8cf" />
          <g stroke={INK} strokeWidth={12} strokeLinecap="round">
            <path d="M250 -40 L350 -40" />
            <path d="M250 0 L350 0" />
            <path d="M250 40 L350 40" />
          </g>
        </g>
      )
    // In the corner of the bill, with a wisp of smoke.
    case 'cigar':
      return (
        <g transform={big(585, 548)}>
          <g transform="translate(585 548) rotate(22)" stroke={INK} strokeWidth={8} strokeLinejoin="round">
            <rect x={0} y={-22} width={190} height={44} rx={18} fill="#7a4a24" />
            <rect x={40} y={-22} width={34} height={44} fill="#d9a441" />
            <rect x={168} y={-22} width={30} height={44} rx={12} fill="#9a9a9a" />
            <circle cx={200} cy={0} r={10} fill="#ff6a2b" stroke="none" />
          </g>
          <path
            d="M780 600 C760 560 810 540 790 500 C770 460 820 440 800 400"
            fill="none"
            stroke="#b9b9b9"
            strokeWidth={9}
            strokeLinecap="round"
          />
        </g>
      )
    default:
      return null
  }
}

/** A wing, hanging from its shoulder; turned by `angle` degrees (the right wing is the left one mirrored). */
function Wing({ side, angle, flap, children }: { side: 'l' | 'r'; angle: number; flap?: boolean; children?: ReactNode }) {
  const origin = side === 'l' ? units(225, 775) : units(675, 775)
  const cls = ['duck-wing', `duck-wing-${side}`, flap ? 'is-flapping' : ''].join(' ')
  const wing = (
    <>
      <path d={WING} fill={BODY} />
      <path d={WING_EDGE} fill="none" stroke={INK} strokeWidth={LINE} strokeLinejoin="round" strokeLinecap="round" />
      {children}
    </>
  )
  return (
    <g className={cls} style={{ transform: `rotate(${angle}deg)`, transformOrigin: origin, transformBox: 'view-box' }}>
      <g transform={`translate(${SHIFT_X} 0) scale(${SCALE})`}>{side === 'l' ? wing : <g transform={MIRROR}>{wing}</g>}</g>
    </g>
  )
}

interface FigureProps {
  wingL?: number
  wingR?: number
  eyesUp?: boolean
  feet?: 'stand' | 'walk' | 'tuck' | 'stretch'
  flap?: boolean
  bob?: boolean
  prop?: DuckProp
}

function Figure({ wingL = 0, wingR = 0, eyesUp = false, feet = 'stand', flap = false, bob = false, prop }: FigureProps) {
  const footY = feet === 'tuck' ? -70 : feet === 'stretch' ? 40 : 0
  const eyeY = eyesUp ? -18 : 0
  const art = `translate(${SHIFT_X} 0) scale(${SCALE})`
  return (
    <g className={bob ? 'duck-bob' : undefined}>
      {/* Feet, behind the body. */}
      <g transform={art}>
        <g transform={`translate(0 ${footY})`}>
          <g className={feet === 'walk' ? 'duck-foot duck-foot-a' : undefined}>
            <path d={FOOT} fill={BILL} stroke={INK} strokeWidth={18} strokeLinejoin="round" />
          </g>
          <g className={feet === 'walk' ? 'duck-foot duck-foot-b' : undefined}>
            <path d={FOOT} transform={MIRROR} fill={BILL} stroke={INK} strokeWidth={18} strokeLinejoin="round" />
          </g>
        </g>
      </g>
      <g transform={art}>
        {/* An outline pass, then a fill pass, so head and body read as one shape. */}
        <g stroke={INK} strokeWidth={LINE * 2} strokeLinejoin="round">
          <path d={HEAD} />
          <path d={BELLY} />
        </g>
        <g fill={BODY}>
          <path d={HEAD} />
          <path d={BELLY} />
        </g>
        {/* The chin, between head and body. */}
        <g fill="none" stroke={INK} strokeWidth={LINE} strokeLinecap="round">
          <path d="M235 725 C280 745 330 752 370 752" />
        </g>
        <circle cx={315} cy={485 + eyeY} r={38} fill={INK} />
        <circle cx={633} cy={413 + eyeY} r={38} fill={INK} />
        <path d={BILL_PATH} fill={BILL} stroke={INK} strokeWidth={LINE} strokeLinejoin="round" />
        {prop === 'cigar' && <Prop kind="cigar" />}
      </g>
      {/* Wings over the body's sides, the right one raised in a wave. */}
      <Wing side="l" angle={wingL} flap={flap}>
        {prop === 'volleyball' && <Prop kind="volleyball" />}
      </Wing>
      <Wing side="r" angle={wingR} flap={flap}>
        {prop === 'dumbbell' && <Prop kind="dumbbell" />}
        {prop === 'grill' && <Prop kind="spatula" />}
      </Wing>
    </g>
  )
}

function body(pose: DuckPose, prop?: DuckProp): ReactNode {
  // The dumbbell and the spatula are held up in the right wing.
  const holding = prop === 'dumbbell' || prop === 'grill'
  switch (pose) {
    case 'stand':
      return <Figure prop={prop} wingR={holding ? -93 : 0} />
    case 'walk':
      return <Figure prop={prop} feet="walk" bob wingL={12} wingR={holding ? -80 : -12} />
    case 'jump':
      return <Figure prop={prop} feet="stretch" wingL={60} wingR={holding ? -120 : -60} eyesUp />
    case 'fly':
      return <Figure prop={prop} feet="tuck" flap wingL={90} wingR={-90} />
  }
}

const VIEW_BOXES: Record<DuckPose, string> = {
  stand: '-4 0 128 140',
  walk: '-4 0 128 140',
  jump: '-20 0 160 140',
  fly: '-30 0 180 140',
}

/** A standing duck is 140 viewBox units tall; every pose is drawn at that same scale. */
const DUCK_UNITS = 140

/** Every pose renders at one scale, set by `--duck-size` (the height of a standing duck, in duck.css). */
export function Duck({ pose = 'stand', prop }: { pose?: DuckPose; prop?: DuckProp }) {
  const unit = `var(--duck-size) / ${DUCK_UNITS}`
  const viewBox = VIEW_BOXES[pose]
  const [, , w, h] = viewBox.split(' ').map(Number)
  return (
    <svg
      viewBox={viewBox}
      style={{ width: `calc(${unit} * ${w})`, height: `calc(${unit} * ${h})` }}
      className={`duck duck-pose-${pose}`}
      aria-hidden
      overflow="visible"
    >
      {body(pose, prop)}
    </svg>
  )
}
