/**
 * The Kairos Dashboard's ambient background (dashboard/src/components/starField.ts): faint stars, a few short
 * constellation lines, the duck mascot drawn as a constellation, and three duck footprints. The drawing code and its
 * numbers are the dashboard's; here the stars are split into layers that drift at different rates as the page scrolls
 * (AmbientField.tsx), while the duck and its footprints hold still, farthest away.
 */

type Point = readonly [number, number]

const STAR_COLORS = ['#65BCE8', '#739CE8', '#B8CADD', '#E4BF80']

/** The dashboard's seed for its app window's field. */
const WINDOW_SEED = 241

/** Front-facing duck: head tuft, oval bill, waving wing and splayed feet (unit coordinates). */
// prettier-ignore
const DUCK_PATHS: Point[][] = [
  [[.20, .39], [.14, .30], [.16, .19], [.24, .10], [.29, .02], [.35, .00], [.42, .05], [.49, .04], [.56, .08], [.68, .12], [.76, .21], [.78, .31], [.73, .40], [.65, .45]],
  [[.20, .39], [.29, .45], [.24, .54], [.20, .65], [.16, .70], [.08, .71], [.10, .82], [.21, .87], [.31, .85], [.35, .78], [.39, .79], [.54, .79], [.60, .83], [.72, .85], [.83, .78], [.75, .70], [.70, .66], [.68, .55]],
  [[.29, .45], [.43, .49]],
  [[.58, .46], [.70, .41], [.80, .32], [.86, .34], [.84, .44], [.78, .52], [.68, .55]],
  [[.41, .30], [.46, .26], [.53, .27], [.59, .30], [.55, .34], [.47, .35], [.40, .33], [.41, .30]],
  [[.23, .57], [.29, .61]],
  [[.61, .60], [.66, .65]],
]
// prettier-ignore
const DUCK_EYES: Point[] = [[.32, .27], [.65, .23]]

// prettier-ignore
const FOOT: Point[] = [[.5, .86], [.15, .48], [.06, .13], [.40, .40], [.5, .02], [.61, .40], [.94, .16], [.85, .49]]
const FOOT_LINES = [
  [0, 1, 2, 3, 4, 5, 6, 7, 0],
  [0, 3],
  [0, 5],
]
/** Footprint positions (fractions of the surface) and rotations. */
// prettier-ignore
const FOOTPRINTS: readonly [number, number, number][] = [[.12, .68, -.28], [.18, .78, .2], [.10, .88, -.22]]

/** One layer of stars. */
export interface StarLayer {
  /** How far the layer moves for each pixel the page scrolls: nearer layers move more. */
  rate: number
  /** This layer's share of the dashboard's star count. */
  share: number
  /** Smallest and largest star radius, in CSS pixels. */
  radius: readonly [number, number]
  /** Whether the layer carries the faint constellation lines. */
  constellations: boolean
  seed: number
}

/** Far to near. Together they hold the dashboard's number of stars; the near ones are a little larger. */
export const STAR_LAYERS: readonly StarLayer[] = [
  { rate: 0.04, share: 0.65, radius: [0.5, 1.15], constellations: true, seed: WINDOW_SEED },
  { rate: 0.055, share: 0.35, radius: [0.75, 1.5], constellations: false, seed: 977 },
]

/** The same linear congruential generator as the dashboard. */
export function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

/** How many stars and constellation lines a surface of this size gets (the dashboard's numbers). */
export function fieldCounts(width: number, height: number): { stars: number; constellations: number } {
  return {
    stars: Math.min(780, Math.round((width * height) / 1350)),
    constellations: Math.max(4, Math.round((width * height) / 47000)),
  }
}

/**
 * How far up a layer has moved, in pixels, after the page scrolled `scrollY`. Each layer is a tile `tile` pixels
 * tall that repeats down the page, so the offset wraps round within one tile.
 */
export function parallaxOffset(scrollY: number, rate: number, tile: number): number {
  if (tile <= 0) return 0
  const offset = (scrollY * rate) % tile
  return offset < 0 ? offset + tile : offset
}

/** Duck size and position: right-hand side, about a third of the way down. */
function duckPlacement(width: number, height: number): { x: number; y: number; size: number } {
  const size = Math.min(290, width * 0.49)
  return { x: width - size - 24, y: height * 0.34, size }
}

function paintDuck(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, opacity: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.strokeStyle = '#D9BD79'
  ctx.lineWidth = 0.65 / size
  ctx.globalAlpha = opacity
  for (const path of DUCK_PATHS) {
    ctx.beginPath()
    path.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
    ctx.stroke()
  }
  ctx.fillStyle = '#E4C985'
  ctx.shadowColor = '#E4C985'
  ctx.shadowBlur = 4 / size
  ctx.globalAlpha = opacity * 2.5
  for (const path of DUCK_PATHS) {
    for (const [px, py] of path) {
      ctx.beginPath()
      ctx.arc(px, py, 0.9 / size, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = opacity * 4
  for (const [px, py] of DUCK_EYES) {
    ctx.beginPath()
    ctx.arc(px, py, 1.7 / size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function paintFootprint(ctx: CanvasRenderingContext2D, size: number, color: string, opacity: number) {
  ctx.save()
  ctx.scale(size, size)
  ctx.strokeStyle = color
  ctx.lineWidth = 0.65 / size
  ctx.globalAlpha = opacity
  for (const line of FOOT_LINES) {
    ctx.beginPath()
    line.forEach((index, j) => (j ? ctx.lineTo(...FOOT[index]) : ctx.moveTo(...FOOT[index])))
    ctx.stroke()
  }
  ctx.shadowColor = color
  ctx.shadowBlur = 5 / size
  ctx.fillStyle = color
  ctx.globalAlpha = opacity * 2.5
  FOOT.forEach(([px, py], i) => {
    ctx.beginPath()
    ctx.arc(px, py, (i % 3 === 0 ? 1.4 : 1) / size, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.restore()
}

const SPRITE_RADIUS = 1.15
const SPRITE_BLUR = 4
/** Room for a star plus its glow, in CSS pixels. */
const SPRITE_SIZE = 2 * (SPRITE_RADIUS + SPRITE_BLUR * 2)
/** Sprites are drawn at 4× so they stay crisp on high-density screens. */
const SPRITE_SCALE = 4

/** One glowing star (the dashboard's arc with a 4px shadow), or null where canvases aren't available. */
function starSprite(color: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = Math.ceil(SPRITE_SIZE * SPRITE_SCALE)
  const ctx = sprite.getContext('2d')
  if (!ctx) return null
  ctx.scale(SPRITE_SCALE, SPRITE_SCALE)
  ctx.shadowColor = color
  ctx.shadowBlur = SPRITE_BLUR * SPRITE_SCALE
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(SPRITE_SIZE / 2, SPRITE_SIZE / 2, SPRITE_RADIUS, 0, Math.PI * 2)
  ctx.fill()
  return sprite
}

/** Copies of the tile above, on and below it, so whatever crosses the tile's top or bottom edge wraps round. */
const WRAPS = [-1, 0, 1]

/**
 * Draw one star layer as a tile `height` pixels tall that repeats seamlessly down the page, on a context already
 * scaled to CSS pixels.
 */
export function paintStarLayer(ctx: CanvasRenderingContext2D, width: number, height: number, layer: StarLayer) {
  const random = seededRandom(layer.seed)
  const counts = fieldCounts(width, height)
  const stars = Math.round(counts.stars * layer.share)
  const [smallest, largest] = layer.radius

  // Blurring each star separately is slow (seconds in WebKit's software renderer), so each colour's glowing star is
  // drawn once and stamped, scaled to each star's radius.
  const sprites = STAR_COLORS.map(starSprite)
  for (let i = 0; i < stars; i++) {
    const x = random() * width
    const y = random() * height
    const radius = smallest + random() * (largest - smallest)
    const sprite = sprites[Math.floor(random() * STAR_COLORS.length)]
    ctx.globalAlpha = 0.25 + random() * 0.24
    if (!sprite) continue
    const size = SPRITE_SIZE * (radius / SPRITE_RADIUS)
    for (const wrap of WRAPS) ctx.drawImage(sprite, x - size / 2, y + wrap * height - size / 2, size, size)
  }

  if (!layer.constellations) {
    ctx.globalAlpha = 1
    return
  }
  for (let i = 0; i < counts.constellations; i++) {
    const points: [number, number][] = [[random() * width, random() * height]]
    for (let j = 0; j < 3; j++) {
      const [x, y] = points[j]
      points.push([x + 12 + random() * 28, y + (random() - 0.5) * 44])
    }
    const [endX, endY] = points[3]
    for (const wrap of WRAPS) {
      const dy = wrap * height
      ctx.beginPath()
      points.forEach(([x, y], j) => (j ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)))
      ctx.strokeStyle = '#79DCEB'
      ctx.globalAlpha = 0.08
      ctx.lineWidth = 0.65
      ctx.stroke()
      ctx.globalAlpha = 0.22
      ctx.fillStyle = '#739CE8'
      ctx.beginPath()
      ctx.arc(endX, endY + dy, 0.95, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

/** Draw the parts that hold still, the duck constellation and its footprints, on a context scaled to CSS pixels. */
export function paintBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const duck = duckPlacement(width, height)
  paintDuck(ctx, duck.x, duck.y, duck.size, 0.035)

  for (const [fx, fy, rotation] of FOOTPRINTS) {
    ctx.save()
    ctx.translate(width * fx, height * fy)
    ctx.rotate(rotation)
    paintFootprint(ctx, Math.min(25, width * 0.055), '#E4BF80', 0.065)
    ctx.restore()
  }
  ctx.globalAlpha = 1
}
