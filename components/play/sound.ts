/** Tiny synth: no audio files. Off until the visitor turns it on. */
let ctx: AudioContext | null = null
let on = false

export function setSound(v: boolean) {
  on = v
  if (v) { ctx ??= new AudioContext(); void ctx.resume() }
}

function note(freq: number, at: number, len: number, type: OscillatorType, vol: number) {
  if (!ctx) return
  const t = ctx.currentTime + at
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(ctx.destination)
  o.start(t); o.stop(t + len)
}

export function play(name: 'tick' | 'wrong' | 'open' | 'solve' | 'win') {
  if (!on) return
  if (name === 'tick') note(660, 0, 0.08, 'triangle', 0.12)
  if (name === 'wrong') { note(190, 0, 0.12, 'square', 0.05); note(150, 0.09, 0.16, 'square', 0.05) }
  if (name === 'open') { note(330, 0, 0.09, 'triangle', 0.1); note(495, 0.06, 0.12, 'triangle', 0.1) }
  if (name === 'solve') [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.08, 0.28, 'triangle', 0.13))
  if (name === 'win') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.11, 0.4, 'triangle', 0.13))
}
