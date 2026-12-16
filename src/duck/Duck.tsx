/**
 * The Kairos duck drawn in SVG, peeking out from behind the hero's k (site.css .hero-hider). It follows the logo
 * kit's mascot: a round yellow head with a tuft, a small body, plain dot eyes glancing to one side, a flat amber
 * bill and thin black linework (colours from the kit's tokens.css). The roaming duck uses the kit's mascot image.
 */
const INK = '#111111'
const BODY = '#ffda68'
const BILL = '#f6bd16'
const FEET = '#f9c93f'

function Wing({ side, angle }: { side: 'l' | 'r'; angle: number }) {
  const x = side === 'l' ? 30 : 90
  const s = side === 'l' ? -1 : 1
  return (
    <g
      className={`duck-wing duck-wing-${side}`}
      style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${x}px 84px`, transformBox: 'view-box' }}
    >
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

/** A standing duck is 140 viewBox units tall; it renders at the height set by `--duck-size`. */
const DUCK_UNITS = 140
const VIEW_BOX = [-4, 0, 128, 140]

export function Duck() {
  const unit = `var(--duck-size) / ${DUCK_UNITS}`
  const [, , w, h] = VIEW_BOX
  /** Eyes (and bill) glance toward the duck's right. */
  const dx = 4
  return (
    <svg
      viewBox={VIEW_BOX.join(' ')}
      style={{ width: `calc(${unit} * ${w})`, height: `calc(${unit} * ${h})` }}
      className="duck"
      aria-hidden
      overflow="visible"
    >
      {/* feet behind the body bottom edge */}
      <ellipse cx={44} cy={127} rx={12} ry={7} fill={FEET} stroke={INK} strokeWidth={2.6} />
      <ellipse cx={76} cy={127} rx={12} ry={7} fill={FEET} stroke={INK} strokeWidth={2.6} />
      {/* tuft: a soft bump with two notches, left of centre like the kit's duck */}
      <path
        d="M38 28 q-3 -18 10 -19 q4 6 9 1 q5 6 10 2 q6 7 1 16"
        fill={BODY}
        stroke={INK}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      {/* outline pass, then fill pass so head and body read as one shape */}
      <g stroke={INK} strokeWidth={5.2}>
        <circle cx={60} cy={52} r={34} />
        <ellipse cx={60} cy={97} rx={33} ry={26} />
      </g>
      <g fill={BODY}>
        <circle cx={60} cy={52} r={34} />
        <ellipse cx={60} cy={97} rx={33} ry={26} />
      </g>
      <circle cx={42 + dx} cy={54} r={3.6} fill={INK} />
      <circle cx={80 + dx} cy={52} r={3.6} fill={INK} />
      {/* bill: a flat, slightly tilted oval below and between the eyes */}
      <path
        d={`M${53 + dx} 64 q9 -6 18 -4 q4 2 1 6 q-9 5 -17 3 q-4 -2 -2 -5z`}
        fill={BILL}
        stroke={INK}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <Wing side="l" angle={60} />
      <Wing side="r" angle={-60} />
    </svg>
  )
}
