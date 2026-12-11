import { useStore } from '../store/useStore'

/*
 * Tiny interface sounds, synthesised with Web Audio (no audio files).
 * Off by default; they only play once the visitor turns sound on, and the
 * audio context is only created after that click (browsers require a gesture).
 */

let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

function audio() {
  if (!useStore.getState().sound) return null
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** One second of white noise with sparse "crackle" spikes, reused by fizz and pour. */
function noiseBuffer(c: AudioContext) {
  if (noise) return noise
  const b = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.35 + (Math.random() < 0.002 ? (Math.random() - 0.5) * 3 : 0)
  return (noise = b)
}

/** A soft water-drop "bloop". `pitch` shifts it (0 = default). */
export function playBloop(pitch = 0) {
  const c = audio()
  if (!c) return
  const t = c.currentTime
  const o = c.createOscillator()
  const g = c.createGain()
  const f = 520 * 2 ** (pitch / 12)
  o.type = 'sine'
  o.frequency.setValueAtTime(f, t)
  o.frequency.exponentialRampToValueAtTime(f * 0.32, t + 0.16)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.22, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + 0.22)
}

/** A short carbonated fizz. */
export function playFizz(length = 0.55) {
  const c = audio()
  if (!c) return
  const t = c.currentTime
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c)
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 5200
  bp.Q.value = 0.7
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.16, t + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  src.connect(bp).connect(g).connect(c.destination)
  src.start(t, Math.random() * 0.3, length + 0.05)
}

/** A rising pour: filtered noise sweeping up as the glass fills. */
export function playPour() {
  const c = audio()
  if (!c) return
  const t = c.currentTime
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c)
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(500, t)
  lp.frequency.exponentialRampToValueAtTime(2400, t + 0.6)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.08)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
  src.connect(lp).connect(g).connect(c.destination)
  src.start(t, 0, 0.75)
}

/** Add-to-bag: a drop, then a little fizz. */
export function playAdd() {
  playBloop(3)
  window.setTimeout(() => playFizz(0.45), 120)
}
