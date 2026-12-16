/**
 * The roaming duck's feet, drawn under its body (duck-figure.svg) in the same coordinates. They are the logo kit's
 * webbed feet from the revised Kairos logo (kairos-logo-revised.svg), set for each pose:
 *  - standing: both feet flat under the body, toes pointing down and out;
 *  - walking: one foot planted, the other kicked up behind with its sole showing; duck.css swaps the two in step
 *    with the waddle.
 */

/** The figure's coordinates (duck-figure.svg's viewBox). */
export const FIGURE_VIEW_BOX = '334 124 304 514'

const INK = '#000000'
const FILL = 'url(#duck-foot-yellow)'
/** The body's centre line, to mirror a foot onto the other side. */
const CENTRE_X = 485.5

/** The kit's left foot (sole view, toes up), outline then fill, centred on (369, 522). */
const LEFT_FOOT = [
  'M 371.00,570.57 C 354.39,565.95 332.38,547.16 320.54,527.50 C 317.59,522.60 317.00,520.67 317.00,515.93 C 317.00,512.56 317.52,509.82 318.27,509.19 C 318.97,508.61 322.66,507.60 326.48,506.93 C 340.84,504.43 345.07,500.71 348.00,488.00 C 349.39,481.97 350.71,478.89 352.40,477.77 C 353.00,477.36 356.15,477.02 359.38,477.02 C 364.12,477.00 366.29,477.59 370.62,480.07 C 378.56,484.61 381.07,485.10 385.63,483.01 C 387.76,482.03 391.97,479.36 394.99,477.07 C 400.19,473.13 400.78,472.93 406.49,473.21 L 412.50,473.50 414.74,478.02 C 415.98,480.50 417.98,486.80 419.19,492.02 C 421.04,499.94 421.39,504.39 421.36,519.00 C 421.32,533.73 420.98,537.75 419.16,544.41 C 417.97,548.77 415.91,554.19 414.57,556.47 C 410.81,562.89 403.94,568.64 397.91,570.43 C 391.63,572.30 377.48,572.37 371.00,570.57 Z',
  'M 374.91,566.56 C 364.38,563.65 347.44,551.89 336.99,540.23 C 330.84,533.37 322.23,520.77 321.39,517.40 C 321.05,516.07 321.30,514.34 321.94,513.57 C 322.59,512.79 326.31,511.62 330.21,510.96 C 344.59,508.54 348.99,504.79 351.89,492.50 C 354.85,479.91 356.95,478.79 367.18,484.38 C 374.83,488.57 381.87,489.86 387.32,488.06 C 389.30,487.41 393.97,484.64 397.71,481.91 C 401.60,479.06 405.35,477.06 406.50,477.22 C 409.31,477.61 412.56,484.66 415.17,496.02 C 418.20,509.18 418.18,529.10 415.13,540.41 C 412.54,550.03 409.56,555.30 403.67,560.74 C 396.47,567.38 385.75,569.54 374.91,566.56 Z',
]
/** The kit's right foot, centred on (598, 521). */
const RIGHT_FOOT = [
  'M 564.50,569.13 C 556.83,565.64 550.28,556.17 546.41,543.00 C 544.83,537.59 544.51,533.39 544.56,518.00 C 544.62,502.46 544.98,498.09 546.81,490.72 C 549.25,480.93 553.07,472.57 555.54,471.62 C 556.43,471.28 559.52,471.00 562.39,471.00 C 567.15,471.00 568.10,471.41 572.95,475.55 C 575.89,478.06 580.07,481.02 582.25,482.13 L 586.21,484.15 594.70,480.07 C 601.90,476.62 604.17,476.00 609.57,476.00 C 617.34,476.00 618.06,476.84 620.38,488.49 C 622.83,500.82 626.16,503.96 639.68,506.67 C 643.98,507.53 648.29,508.93 649.25,509.77 C 650.53,510.90 651.00,512.82 650.99,516.90 C 650.98,524.31 647.67,530.00 637.15,540.69 C 623.66,554.41 608.82,564.42 595.28,568.93 C 586.91,571.72 570.41,571.83 564.50,569.13 Z',
  'M 568.50,565.13 C 560.82,561.64 554.24,552.12 550.43,539.00 C 547.65,529.44 547.86,506.78 550.83,494.72 C 553.24,484.95 557.06,476.58 559.54,475.62 C 562.48,474.50 563.56,474.95 568.95,479.55 C 580.44,489.36 586.07,490.20 598.88,484.00 C 603.43,481.80 608.23,480.00 609.55,480.00 C 612.85,480.00 614.50,483.02 616.38,492.49 C 618.83,504.82 622.16,507.96 635.68,510.67 C 643.70,512.28 647.01,514.10 646.99,516.90 C 646.97,520.16 640.97,528.74 633.15,536.69 C 609.84,560.39 583.52,571.97 568.50,565.13 Z',
]

function Foot({ paths, transform }: { paths: string[]; transform: string }) {
  return (
    <g transform={transform}>
      <path d={paths[0]} fill={INK} fillRule="evenodd" />
      <path d={paths[1]} fill={FILL} fillRule="evenodd" />
    </g>
  )
}

/** A planted foot under the body's left side: turned toes down and out, at 0.62 of the kit's size. */
const PLANTED = 'translate(442 578) rotate(225) scale(0.62) translate(-369 -522)'
/** The other foot kicked up behind, its sole showing, toes up and out. */
const LIFTED = 'translate(583 564) rotate(-20) scale(0.62) translate(-598 -521)'
const MIRROR = `translate(${2 * CENTRE_X} 0) scale(-1 1)`

export function DuckFeet() {
  return (
    <svg viewBox={FIGURE_VIEW_BOX} className="duck-feet" aria-hidden overflow="visible">
      <defs>
        <linearGradient id="duck-foot-yellow" gradientUnits="userSpaceOnUse" x1="420" y1="130" x2="520" y2="570">
          <stop offset="0" stopColor="#FFE077" />
          <stop offset=".58" stopColor="#FFDF73" />
          <stop offset="1" stopColor="#FFD367" />
        </linearGradient>
      </defs>
      <g className="duck-feet-stand">
        <Foot paths={LEFT_FOOT} transform={PLANTED} />
        <g transform={MIRROR}>
          <Foot paths={LEFT_FOOT} transform={PLANTED} />
        </g>
      </g>
      {/* Left foot down, right foot up; then the mirror image. */}
      <g className="duck-feet-walk-a">
        <Foot paths={LEFT_FOOT} transform={PLANTED} />
        <Foot paths={RIGHT_FOOT} transform={LIFTED} />
      </g>
      <g className="duck-feet-walk-b" transform={MIRROR}>
        <Foot paths={LEFT_FOOT} transform={PLANTED} />
        <Foot paths={RIGHT_FOOT} transform={LIFTED} />
      </g>
    </svg>
  )
}
