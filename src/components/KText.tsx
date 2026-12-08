/**
 * Text whose every 'i' wears the Kairos wordmark's amber dot. The letter stays a real 'i' (for copying
 * and screen readers) but is drawn without its own dot: its fill is transparent and a dotless 'ı' is
 * drawn over it, then the wordmark's dot is placed above (.kai-i in site.css).
 *
 * The dot follows the logo kit's wordmark (wordmark/kairos-wordmark-color-on-dark.svg): a rectangle as
 * wide as the i's stem, 0.885 of that tall, sitting above the stem with a gap of 0.2955 of the stem's
 * width. The stem is measured from the element's own font, so the dot fits any weight or size.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'

const DOT_HEIGHT = 58 / 65.54
const DOT_GAP = 19.37 / 65.54

interface IMetrics {
  /** All in em: the stem's left edge from the glyph origin, its width and its top above the baseline, and the font's ascent and descent. */
  stemLeft: number
  stemWidth: number
  stemTop: number
  ascent: number
  descent: number
}

const cache = new Map<string, IMetrics>()

function measureI(font: string): IMetrics {
  const hit = cache.get(font)
  if (hit) return hit
  const px = 100
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.font = font.replace(/\d+(\.\d+)?px/, `${px}px`)
  const m = ctx.measureText('ı')
  const metrics = {
    stemLeft: -m.actualBoundingBoxLeft / px,
    stemWidth: (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / px,
    stemTop: m.actualBoundingBoxAscent / px,
    ascent: m.fontBoundingBoxAscent / px,
    descent: m.fontBoundingBoxDescent / px,
  }
  cache.set(font, metrics)
  return metrics
}

function DottedText({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [metrics, setMetrics] = useState<IMetrics | null>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    let live = true
    const cs = getComputedStyle(node)
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    document.fonts.load(font, 'iı').then(() => {
      if (live) setMetrics(measureI(font))
    })
    return () => {
      live = false
    }
  }, [])

  let style: CSSProperties | undefined
  if (metrics) {
    const { stemLeft, stemWidth, stemTop, ascent, descent } = metrics
    style = {
      '--i-box': `${ascent + descent}em`,
      '--dot-left': `${stemLeft}em`,
      '--dot-width': `${stemWidth}em`,
      '--dot-height': `${stemWidth * DOT_HEIGHT}em`,
      '--dot-bottom': `${descent + stemTop + stemWidth * DOT_GAP}em`,
    } as CSSProperties
  }
  const parts = text.split('i')
  return (
    <span ref={ref} className={metrics ? 'ktext is-measured' : 'ktext'} style={style}>
      {parts.map((part, n) => (
        <span key={n}>
          {part}
          {n < parts.length - 1 && <span className="kai-i">i</span>}
        </span>
      ))}
    </span>
  )
}

export function KText({ text }: { text: string }) {
  return text.includes('i') ? <DottedText text={text} /> : <>{text}</>
}
