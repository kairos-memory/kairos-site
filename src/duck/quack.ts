/**
 * The duck's quack: a recorded duck (assets/duck-quack.mp3, from the Freesound community), played with the Web Audio
 * API so quick clicks can overlap. Each quack varies its pitch a little so repeats sound natural.
 */
import quackUrl from '../assets/duck-quack.mp3'

let context: AudioContext | null = null
let sound: Promise<AudioBuffer | null> | null = null

/** Fetch and decode the recording once, on the first quack. */
function load(ctx: AudioContext): Promise<AudioBuffer | null> {
  sound ??= fetch(quackUrl)
    .then((response) => response.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
    .catch(() => null)
  return sound
}

export function quack() {
  try {
    context ??= new AudioContext()
    const ctx = context
    // Browsers start audio suspended until the page is clicked; this is called from a click.
    if (ctx.state === 'suspended') void ctx.resume()
    void load(ctx).then((buffer) => {
      if (!buffer) return
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = 1 + (Math.random() - 0.5) * 0.12
      const level = ctx.createGain()
      level.gain.value = 0.8
      source.connect(level).connect(ctx.destination)
      source.start()
    })
  } catch {
    // No Web Audio (very old browser): the ducks stay silent.
  }
}
