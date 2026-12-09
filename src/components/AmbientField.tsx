import { useEffect, useRef } from 'react'

import { paintBackdrop, paintStarLayer, parallaxOffset, STAR_LAYERS } from './starField'

/**
 * The Kairos Dashboard's faint star field (starField.ts), fixed behind the page. The duck constellation holds still;
 * each star layer is one window-sized tile, repeated down the layer, that slides up at its own rate as the page
 * scrolls, so nearer stars pass faster (parallax). With reduced motion the stars hold still too.
 *
 * Drawing hundreds of glowing stars is costly, so tiles are redrawn only when the window gets wider, narrower or
 * taller (at most once per frame), never on scroll: scrolling only moves the layers. A tile never shrinks while the
 * width stays the same, so a phone's toolbar sliding in and out does not redraw it.
 * Decorative only: hidden from assistive technology, no pointer events.
 */
export function AmbientField() {
  const backdrop = useRef<HTMLCanvasElement>(null)
  const layers = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const canvas = backdrop.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0
    let tile = 0
    let ratio = 0
    let frame = 0
    let live = true
    const urls: string[] = []

    function place() {
      const scrollY = reduced.matches ? 0 : window.scrollY
      STAR_LAYERS.forEach((layer, i) => {
        const node = layers.current[i]
        if (node) node.style.transform = `translate3d(0, ${-parallaxOffset(scrollY, layer.rate, tile)}px, 0)`
      })
    }

    function draw() {
      const w = document.documentElement.clientWidth
      const h = Math.max(window.innerHeight, w === width ? tile : 0)
      const r = Math.min(window.devicePixelRatio || 1, 2)
      if (!w || !h || (w === width && h === tile && r === ratio)) return
      width = w
      tile = h
      ratio = r

      canvas!.width = Math.round(w * r)
      canvas!.height = Math.round(h * r)
      canvas!.style.height = `${h}px`
      ctx!.setTransform(r, 0, 0, r, 0, 0)
      paintBackdrop(ctx!, w, h)

      // Each tile is painted once and shown as a repeating background image, so the layer can be two tiles tall
      // (enough to cover the window at any offset) while the browser keeps only one tile in memory.
      STAR_LAYERS.forEach((layer, i) => {
        const tileCanvas = document.createElement('canvas')
        tileCanvas.width = Math.round(w * r)
        tileCanvas.height = Math.round(h * r)
        const tileCtx = tileCanvas.getContext('2d')
        if (!tileCtx) return
        tileCtx.setTransform(r, 0, 0, r, 0, 0)
        paintStarLayer(tileCtx, w, h, layer)
        tileCanvas.toBlob((blob) => {
          const node = layers.current[i]
          // Skip a tile that a newer draw has replaced.
          if (!live || !blob || !node || w !== width || h !== tile || r !== ratio) return
          if (urls[i]) URL.revokeObjectURL(urls[i])
          urls[i] = URL.createObjectURL(blob)
          node.style.backgroundImage = `url(${urls[i]})`
          node.style.backgroundSize = `${w}px ${h}px`
          node.style.height = `${2 * h}px`
        })
      })
      place()
    }

    function onScroll() {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0
          place()
        })
      }
    }
    function onResize() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        draw()
        place()
      })
    }

    draw()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      live = false
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  return (
    <div className="ambient-field" aria-hidden="true">
      <canvas ref={backdrop} className="ambient-backdrop" />
      {STAR_LAYERS.map((layer, i) => (
        <div
          key={layer.seed}
          className="ambient-layer"
          ref={(node) => {
            layers.current[i] = node
          }}
        />
      ))}
    </div>
  )
}
