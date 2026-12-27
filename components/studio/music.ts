import { asset } from '@/lib/site'

/**
 * Background song for the 3D desk (public/studio/desk-music.mp3, already at a gentle volume).
 * It is only downloaded when the visitor presses Play, never starts by itself, and loops.
 */
export interface Music {
  play(): void
  pause(): void
  dispose(): void
}

/** `onChange` says whether the song is on, also when it fails to load or is stopped from headphones or a lock screen. */
export function createMusic(onChange: (on: boolean) => void): Music {
  const song = new Audio(asset('/studio/desk-music.mp3'))
  song.loop = true
  song.volume = 0
  let on = false, fade = 0, ours = false // ours: we paused it, not the visitor's headphones

  const set = (value: boolean) => { on = value; onChange(value) }
  const stop = () => { ours = true; song.pause() }
  const start = () => { ours = false; song.play().catch((e: DOMException) => { if (on && e.name !== 'AbortError') set(false) }) }
  // iPhones ignore volume changes: there the song simply starts and stops
  const fadeTo = (goal: number, ms: number, done?: () => void) => {
    clearInterval(fade)
    const step = (goal - song.volume) / (ms / 40), end = performance.now() + ms
    fade = window.setInterval(() => {
      const over = performance.now() >= end
      song.volume = over ? goal : Math.min(1, Math.max(0, song.volume + step))
      if (over) { clearInterval(fade); done?.() }
    }, 40)
  }
  const hidden = () => { if (!on) return; if (document.hidden) stop(); else start() }
  const paused = () => { if (on && !ours) set(false) }
  document.addEventListener('visibilitychange', hidden)
  song.addEventListener('pause', paused)

  return {
    play() { set(true); start(); fadeTo(1, 1200) },
    pause() { set(false); fadeTo(0, 500, stop) },
    dispose() {
      on = false
      clearInterval(fade); stop()
      document.removeEventListener('visibilitychange', hidden)
      song.removeEventListener('pause', paused)
      song.removeAttribute('src'); song.load()
    },
  }
}
