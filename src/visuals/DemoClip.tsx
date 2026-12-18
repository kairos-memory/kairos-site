import { useEffect, useRef } from 'react'

/**
 * A silent recording of the Kairos dashboard. It starts from the beginning when it scrolls into view and pauses when it
 * leaves; readers who prefer reduced motion get the poster and the player's own controls instead.
 */
export function DemoClip({ src, poster, label }: { src: string; poster: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const node = video.current
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        // A browser may still refuse to autoplay; the controls remain.
        if (entry.isIntersecting) node.play().catch(() => {})
        else node.pause()
      },
      { threshold: 0.4 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return (
    <video ref={video} className="demo-clip" src={src} poster={poster} aria-label={label} width={1440} height={900} muted loop playsInline controls preload="none" />
  )
}
