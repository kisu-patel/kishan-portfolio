/**
 * RETIRED, not used by the site: replaced by the song in music.ts. Kept on purpose.
 * Calm background music for the 3D desk, composed here and played with the Web Audio API.
 * No audio files, so nothing to download and no licence to worry about. It never starts by itself.
 */
export interface Music {
  play(): Promise<void>
  pause(): void
  dispose(): void
}

const BEAT = 60 / 74
const BAR = BEAT * 4
const LEVEL = 1.2
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

// Four warm chords, two bars each. Notes are MIDI numbers.
const CHORDS = [
  { bass: 41, notes: [57, 60, 64, 67] }, // F major 9
  { bass: 40, notes: [55, 59, 62, 67] }, // E minor 7
  { bass: 38, notes: [53, 57, 60, 64] }, // D minor 9
  { bass: 36, notes: [55, 59, 62, 64] }, // C major 9
]
const TUNE = [72, 74, 76, 79, 81, 84]

/** Wires up the instruments on any audio context and returns a function that writes one bar of music at time t. */
export function band(ac: BaseAudioContext, out: AudioNode) {
  let n = 20260
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647

  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
  const nd = noise.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = rnd() * 2 - 1

  const mix = ac.createGain(), warm = ac.createBiquadFilter(), glue = ac.createDynamicsCompressor()
  warm.type = 'lowpass'; warm.frequency.value = 3400
  glue.threshold.value = -18; glue.ratio.value = 3
  mix.connect(warm).connect(glue).connect(out)

  // A small soft room
  const room = ac.createConvolver(), wet = ac.createGain(), ir = ac.createBuffer(2, ac.sampleRate * 1.8, ac.sampleRate)
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * (1 - i / d.length) ** 3 }
  room.buffer = ir; wet.gain.value = 0.22
  room.connect(wet).connect(mix)

  const env = (t: number, peak: number, attack: number, length: number) => {
    const g = ac.createGain()
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    return g
  }
  const osc = (type: OscillatorType, f: number, t: number, length: number, to: AudioNode) => {
    const o = ac.createOscillator()
    o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + length + 0.05)
    return o
  }
  // Soft electric piano: a sine whose tone is gently shaken by a second one, like a worn record
  const keys = (midi: number, t: number, vol: number, length: number) => {
    const g = env(t, vol, 0.012, length), f = hz(midi)
    g.connect(mix); g.connect(room)
    const o = osc('sine', f, t, length, g), shine = env(t, f * 0.9, 0.005, length * 0.35)
    shine.connect(o.frequency); osc('sine', f * 2, t, length, shine)
    const wow = ac.createGain(); wow.gain.value = 5; wow.connect(o.detune); osc('sine', 0.7, t, length, wow)
  }
  const hiss = (t: number, vol: number, length: number, type: BiquadFilterType, f: number) => {
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = env(t, vol, 0.002, length)
    s.buffer = noise; q.type = type; q.frequency.value = f
    s.connect(q).connect(g).connect(mix); s.start(t, rnd() * 1.5, length + 0.05)
  }

  return (bar: number, t: number) => {
    const chord = CHORDS[Math.floor(bar / 2) % 4], second = bar % 2 === 1
    // Keys: a slow strum, answered later in the bar
    chord.notes.forEach((m, i) => keys(m, t + i * 0.022, 0.085, second ? 2.2 : 3.4))
    if (second) chord.notes.slice(1).forEach((m, i) => keys(m, t + BEAT * 2.5 + i * 0.015, 0.05, 1.5))
    // Bass
    for (const [at, m] of [[0, chord.bass], [second ? 2.5 : 2.66, chord.bass + (second ? 7 : 0)]]) {
      const g = env(t + at * BEAT, 0.2, 0.02, BEAT * 1.6); g.connect(mix)
      osc('triangle', hz(m), t + at * BEAT, BEAT * 1.6, g)
    }
    // Drums join after four bars
    if (bar >= 4) {
      for (const at of second ? [0, 1.66, 2.5] : [0, 2.5]) {
        const g = env(t + at * BEAT, 0.42, 0.004, 0.22); g.connect(mix)
        osc('sine', 118, t + at * BEAT, 0.22, g).frequency.exponentialRampToValueAtTime(46, t + at * BEAT + 0.12)
      }
      for (const at of [1, 3]) hiss(t + at * BEAT, 0.13, 0.16, 'bandpass', 1700)
      for (let i = 0; i < 8; i++) hiss(t + (Math.floor(i / 2) + (i % 2 ? 0.62 : 0)) * BEAT, i % 2 ? 0.02 : 0.035, 0.05, 'highpass', 6500)
    }
    // A few notes of melody, never the same twice, resting every other phrase
    if (bar >= 4 && bar % 4 !== 3) {
      let at = rnd() < 0.5 ? 0.62 : 1, k = Math.floor(rnd() * TUNE.length)
      for (let i = 0; i < 3 && at < 3.7; i++) {
        keys(TUNE[k], t + at * BEAT, 0.08, 1.6)
        at += rnd() < 0.5 ? 0.62 : 1; k = Math.max(0, Math.min(TUNE.length - 1, k + (rnd() < 0.5 ? -1 : 1)))
      }
    }
    // Vinyl crackle
    for (let i = 0; i < 9; i++) hiss(t + rnd() * BAR, 0.008 + rnd() * 0.02, 0.008, 'highpass', 2500)
  }
}

export function createMusic(): Music {
  let ac: AudioContext | null = null, master: GainNode | null = null, write: ReturnType<typeof band> | null = null
  let timer = 0, bar = 0, next = 0, on = false, off = 0

  // Bars are written about two seconds ahead, so a busy page never makes the music stutter
  const fill = () => { while (ac && write && next < ac.currentTime + 2) { write(bar++, next); next += BAR } }
  const hidden = () => { if (!ac || !on) return; if (document.hidden) void ac.suspend(); else void ac.resume() }

  return {
    async play() {
      if (!ac) {
        ac = new AudioContext()
        master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination)
        write = band(ac, master)
        document.addEventListener('visibilitychange', hidden)
      }
      on = true
      clearTimeout(off)
      await ac.resume()
      if (!on || !ac) return
      next = Math.max(next, ac.currentTime + 0.1)
      fill()
      clearInterval(timer); timer = window.setInterval(fill, 400)
      const g = master!.gain, t = ac.currentTime
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(LEVEL, t + 1.2)
    },
    pause() {
      on = false
      if (!ac || !master) return
      const g = master.gain, t = ac.currentTime
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.5)
      off = window.setTimeout(() => { clearInterval(timer); if (!on) void ac?.suspend() }, 600)
    },
    dispose() {
      on = false
      clearTimeout(off); clearInterval(timer)
      document.removeEventListener('visibilitychange', hidden)
      void ac?.close(); ac = null; next = 0; bar = 0
    },
  }
}
