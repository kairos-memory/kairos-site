/**
 * A recording of Kairos in use, with sound. The poster shows until the reader presses play.
 */
export function DemoClip({ src, poster, label }: { src: string; poster: string; label: string }) {
  return <video className="demo-clip" src={src} poster={poster} aria-label={label} width={1920} height={1080} playsInline controls preload="none" />
}
