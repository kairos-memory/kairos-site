/**
 * A short duck quack, made with the Web Audio API (no sound file): a buzzy sawtooth whose pitch drops, shaped by
 * two nasal resonances and a quick swell and fade. Each quack varies its pitch a little so repeats sound natural.
 */
let context: AudioContext | null = null

export function quack() {
  try {
    context ??= new AudioContext()
    const ctx = context
    // Browsers start audio suspended until the page is clicked; this is called from a click.
    if (ctx.state === 'suspended') void ctx.resume()
    const now = ctx.currentTime
    const pitch = 1 + (Math.random() - 0.5) * 0.16

    const voice = ctx.createOscillator()
    voice.type = 'sawtooth'
    voice.frequency.setValueAtTime(520 * pitch, now)
    voice.frequency.exponentialRampToValueAtTime(330 * pitch, now + 0.16)

    // Two nasal resonances, mixed.
    const nose = ctx.createBiquadFilter()
    nose.type = 'bandpass'
    nose.frequency.value = 1150 * pitch
    nose.Q.value = 6
    const throat = ctx.createBiquadFilter()
    throat.type = 'bandpass'
    throat.frequency.value = 2300 * pitch
    throat.Q.value = 9

    const level = ctx.createGain()
    level.gain.setValueAtTime(0.0001, now)
    level.gain.exponentialRampToValueAtTime(0.5, now + 0.02)
    level.gain.exponentialRampToValueAtTime(0.25, now + 0.1)
    level.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)

    voice.connect(nose).connect(level)
    voice.connect(throat).connect(level)
    level.connect(ctx.destination)
    voice.start(now)
    voice.stop(now + 0.22)
  } catch {
    // No Web Audio (very old browser): the ducks stay silent.
  }
}
