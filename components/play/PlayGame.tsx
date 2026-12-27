'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { DISTRICTS, DISTRICT_MAP, SPAWN, WORLD, World } from './world'
import { PUZZLES } from './puzzles'
import SectionContent from './ContentPanel'
import { play, setSound } from './sound'

/**
 * "Wireframe to World": the playable portfolio at /play.
 * The visitor is a cursor in an undesigned world; fixing a UX flaw in each district colours it in and
 * opens that section's real content. Movement and camera run in one rAF loop on refs and write
 * transforms straight to the DOM (same approach as hooks/useCanvas.ts); React state only holds UI.
 */
const SAVE_KEY = 'play.done'
const ALL = DISTRICTS.map(d => d.id)
const SPEED = 760

type Mode = { kind: 'intro' } | { kind: 'roam' } | { kind: 'puzzle' | 'reveal' | 'read'; id: string } | { kind: 'win' }

const NPCS = [
  { name: 'Client', home: 'about', dx: 620, dy: 330, says: 'Can the logo be bigger?' },
  { name: 'Developer', home: 'services', dx: -540, dy: 470, says: 'It works on my machine.' },
  { name: 'PM', home: 'experience', dx: -520, dy: -560, says: 'Small change, before lunch?' },
  { name: 'User', home: 'contact', dx: 560, dy: -330, says: 'Where do I click?' },
]

export default function PlayGame() {
  const [mode, setMode] = useState<Mode>({ kind: 'intro' })
  const [done, setDone] = useState<string[]>([])
  const [near, setNear] = useState<string | null>(null)
  const [soundOn, setSoundOn] = useState(false)

  const viewRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<HTMLDivElement>(null)
  const trailRef = useRef<HTMLCanvasElement>(null)
  const guideRef = useRef<HTMLSpanElement>(null)
  const npcRefs = useRef<(HTMLDivElement | null)[]>([])

  const g = useRef({
    x: SPAWN.x, y: SPAWN.y, vx: 0, vy: 0,
    cx: SPAWN.x, cy: SPAWN.y, z: 0,
    keys: new Set<string>(),
    target: null as { x: number; y: number } | null,
    openOnArrive: null as string | null,
    held: false, px: 0, py: 0,
    near: null as string | null,
    trail: [] as { x: number; y: number; t: number }[],
  })
  // The loop and window listeners read the latest state from here instead of re-subscribing
  const live = useRef({ mode, done })
  live.current = { mode, done }

  const next = useMemo(() => DISTRICTS.find(d => !done.includes(d.id)) ?? null, [done])
  const nextRef = useRef(next)
  nextRef.current = next

  /* ── Progress ──────────────────────────────────────────────── */
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(SAVE_KEY) ?? '[]')
      if (Array.isArray(saved)) setDone(ALL.filter(id => saved.includes(id)))
    } catch {}
  }, [])
  const save = useCallback((ids: string[]) => {
    setDone(ids)
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(ids)) } catch {}
  }, [])

  /* ── Actions ───────────────────────────────────────────────── */
  const open = useCallback((id: string) => {
    const s = g.current
    s.target = null; s.openOnArrive = null; s.held = false; s.keys.clear()
    play('open')
    setMode({ kind: live.current.done.includes(id) ? 'read' : 'puzzle', id })
  }, [])

  const travel = useCallback((id: string, thenOpen = true) => {
    const d = DISTRICT_MAP.get(id)!
    const s = g.current
    s.target = { x: d.x, y: d.y + 215 }
    s.openOnArrive = thenOpen ? id : null
    setMode({ kind: 'roam' })
  }, [])

  const solve = useCallback((id: string) => {
    play('solve')
    if (!live.current.done.includes(id)) save([...live.current.done, id])
    setMode({ kind: 'reveal', id })
  }, [save])

  // Let the colour flood the district before its content slides in
  useEffect(() => {
    if (mode.kind !== 'reveal') return
    const t = setTimeout(() => setMode({ kind: 'read', id: mode.id }), 1500)
    return () => clearTimeout(t)
  }, [mode])

  const wonRef = useRef(false)
  const closePanel = useCallback(() => {
    if (live.current.done.length === ALL.length && !wonRef.current) {
      wonRef.current = true
      play('win')
      setMode({ kind: 'win' })
    } else setMode({ kind: 'roam' })
  }, [])

  const revealAll = useCallback(() => {
    wonRef.current = true // they skipped the game, so don't congratulate them for winning it
    save(ALL)
    travel('work')
  }, [save, travel])

  const restart = useCallback(() => {
    wonRef.current = false
    save([])
    const s = g.current
    s.x = SPAWN.x; s.y = SPAWN.y; s.trail = []; s.target = null
    setMode({ kind: 'roam' })
  }, [save])

  const start = useCallback(() => {
    if (live.current.done.length === ALL.length) wonRef.current = true
    setMode({ kind: 'roam' })
  }, [])

  /* ── Keyboard ──────────────────────────────────────────────── */
  useEffect(() => {
    const MOVE: Record<string, string> = {
      arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r',
    }
    const down = (e: KeyboardEvent) => {
      const { mode: m } = live.current
      if (e.key === 'Escape') {
        if (m.kind === 'puzzle' || m.kind === 'win') setMode({ kind: 'roam' })
        if (m.kind === 'read') closePanel()
        return
      }
      if (m.kind !== 'roam' || e.metaKey || e.ctrlKey || e.altKey) return
      const dir = MOVE[e.key.toLowerCase()]
      if (dir) {
        e.preventDefault()
        g.current.keys.add(dir)
        g.current.target = null; g.current.openOnArrive = null
        return
      }
      const onControl = (e.target as Element).closest?.('a, button')
      if ((e.key.toLowerCase() === 'e' || (!onControl && (e.key === 'Enter' || e.key === ' '))) && g.current.near) {
        e.preventDefault()
        open(g.current.near)
      }
    }
    const up = (e: KeyboardEvent) => { const dir = MOVE[e.key.toLowerCase()]; if (dir) g.current.keys.delete(dir) }
    const blur = () => g.current.keys.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [open, closePanel])

  /* ── Pointer: press and hold to steer, tap a building to visit it ── */
  const press = useRef({ x: 0, y: 0, t: 0 })
  const onPointerDown = (e: React.PointerEvent) => {
    if (mode.kind !== 'roam' || e.button !== 0) return
    press.current = { x: e.clientX, y: e.clientY, t: performance.now() }
    Object.assign(g.current, { held: true, px: e.clientX, py: e.clientY, openOnArrive: null })
  }
  const onPointerMove = (e: React.PointerEvent) => { g.current.px = e.clientX; g.current.py = e.clientY }
  const onPointerUp = () => { g.current.held = false }
  const onWorldClick = (e: React.MouseEvent) => {
    if (mode.kind !== 'roam') return
    const el = (e.target as Element).closest<HTMLElement>('[data-district]')
    const p = press.current
    // detail 0 = keyboard activation of a focused building
    const tap = e.detail === 0 || (performance.now() - p.t < 350 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10)
    if (el && tap) travel(el.dataset.district!)
  }

  /* ── Game loop ─────────────────────────────────────────────── */
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cv = trailRef.current!, ctx = cv.getContext('2d')!
    let vw = 0, vh = 0, raf = 0, last = performance.now()
    const resize = () => {
      vw = window.innerWidth; vh = window.innerHeight
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = vw * dpr; cv.height = vh * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    viewRef.current!.style.opacity = '1' // hidden until the loop has positioned everything
    window.addEventListener('resize', resize)

    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      const s = g.current, m = live.current.mode
      const narrow = vw < 760
      const baseZ = Math.min(1.1, Math.max(narrow ? 0.44 : 0.55, Math.min(vw / 1500, vh / 900)))

      // 1. Steering
      let ax = 0, ay = 0
      if (m.kind === 'roam') {
        if (s.keys.has('l')) ax--
        if (s.keys.has('r')) ax++
        if (s.keys.has('u')) ay--
        if (s.keys.has('d')) ay++
        if (s.held) s.target = { x: s.cx + (s.px - vw / 2) / s.z, y: s.cy + (s.py - vh / 2) / s.z }
      }
      let speed = SPEED
      const len = Math.hypot(ax, ay)
      if (len) { ax /= len; ay /= len }
      else if (s.target && m.kind === 'roam') {
        const dx = s.target.x - s.x, dy = s.target.y - s.y, dist = Math.hypot(dx, dy)
        // A trip to a chosen building is quicker the further away it is
        const top = s.openOnArrive ? Math.max(SPEED * 1.3, Math.min(2600, dist * 2.2)) : SPEED * 1.15
        if (dist < 14) {
          const id = s.openOnArrive
          s.target = null; s.openOnArrive = null
          if (id) open(id)
        } else { ax = dx / dist; ay = dy / dist; speed = Math.min(top, dist * 7) }
      }
      const ease = 1 - Math.exp(-dt * 11)
      s.vx += (ax * speed - s.vx) * ease
      s.vy += (ay * speed - s.vy) * ease
      s.x = Math.min(WORLD.w - 60, Math.max(60, s.x + s.vx * dt))
      s.y = Math.min(WORLD.h - 60, Math.max(60, s.y + s.vy * dt))

      // 2. Camera: follow the player, or frame the open district beside its panel
      let tx = s.x + s.vx * 0.18, ty = s.y + s.vy * 0.18, tz = baseZ
      if (m.kind === 'reveal' || m.kind === 'read' || m.kind === 'puzzle') {
        const d = DISTRICT_MAP.get(m.id)!
        const reading = m.kind === 'read'
        const freeW = reading && !narrow ? vw - Math.min(720, vw * 0.54) : vw
        const freeH = reading && narrow ? vh * 0.3 : vh
        tz = Math.min(1.15, (freeW * 0.88) / 900, (freeH * 0.8) / 640)
        tx = d.x + (vw - freeW) / 2 / tz
        ty = d.y + (vh - freeH) / 2 / tz
      } else {
        const hx = vw / 2 / tz, hy = vh / 2 / tz
        tx = Math.min(WORLD.w - hx + 40, Math.max(hx - 40, tx))
        ty = Math.min(WORLD.h - hy + 90, Math.max(hy - 90, ty))
      }
      if (!s.z) { s.z = tz; s.cx = tx; s.cy = ty }
      const ce = calm ? 1 : 1 - Math.exp(-dt * 5)
      s.cx += (tx - s.cx) * ce; s.cy += (ty - s.cy) * ce; s.z += (tz - s.z) * ce
      const ox = vw / 2 - s.cx * s.z, oy = vh / 2 - s.cy * s.z
      worldRef.current!.style.transform = `translate(${ox}px,${oy}px) scale(${s.z})`

      // 3. Player and its paint trail
      const ps = Math.max(0.8, s.z)
      const tilt = calm ? 0 : Math.max(-22, Math.min(22, s.vx * 0.022))
      playerRef.current!.style.transform = `translate(${s.x * s.z + ox}px,${s.y * s.z + oy}px) scale(${ps}) rotate(${tilt}deg)`
      if (!calm && Math.hypot(s.vx, s.vy) > 40) s.trail.push({ x: s.x, y: s.y, t: now })
      while (s.trail.length && now - s.trail[0].t > 650) s.trail.shift()
      ctx.clearRect(0, 0, vw, vh)
      ctx.lineCap = 'round'; ctx.strokeStyle = '#ff2e63'
      for (let i = 1; i < s.trail.length; i++) {
        const a = s.trail[i - 1], b = s.trail[i]
        ctx.lineWidth = Math.max(0.5, (1 - (now - b.t) / 650) * 20 * ps)
        ctx.beginPath(); ctx.moveTo(a.x * s.z + ox, a.y * s.z + oy); ctx.lineTo(b.x * s.z + ox, b.y * s.z + oy); ctx.stroke()
      }

      // 4. What are we next to?
      const hit = DISTRICTS.find(d => Math.abs(s.x - d.x) < 450 && Math.abs(s.y - d.y) < 340)?.id ?? null
      if (hit !== s.near) { s.near = hit; setNear(hit) }

      // 5. The other cursors on the file
      NPCS.forEach((n, i) => {
        const el = npcRefs.current[i], h = DISTRICT_MAP.get(n.home)!
        if (!el) return
        const t = calm ? 0 : now / 1000 + i * 9
        const x = h.x + n.dx + Math.sin(t * 0.5) * 80, y = h.y + n.dy + Math.cos(t * 0.7) * 46
        el.style.transform = `translate(${x}px,${y}px)`
        el.classList.toggle('talk', Math.hypot(s.x - x, s.y - y) < 280)
      })

      // 6. Compass to the next unfixed district
      const nx = nextRef.current
      if (guideRef.current && nx) guideRef.current.style.transform = `rotate(${Math.atan2(nx.y - s.y, nx.x - s.x)}rad)`

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize) }
  }, [open])

  const roaming = mode.kind === 'roam'
  const nearD = near ? DISTRICT_MAP.get(near)! : null
  const pct = Math.round((done.length / ALL.length) * 100)

  return (
    <MotionConfig reducedMotion="user">
      <main className={`pg${done.length === ALL.length ? ' complete' : ''}`}>
        <h1 className="pg-sr">Kishan S. Patel, playable portfolio</h1>
        <div ref={viewRef} className="pg-view" inert={!roaming}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={onPointerUp}
          onClick={onWorldClick} onContextMenu={e => e.preventDefault()}>
          <div ref={worldRef} className="pg-world" style={{ width: WORLD.w, height: WORLD.h }}>
            <World done={done} near={roaming ? near : null} />
            {NPCS.map((n, i) => (
              <div key={n.name} ref={el => { npcRefs.current[i] = el }} aria-hidden="true"
                className={`pg-npc${done.includes(n.home) ? ' done' : ''}`} style={{ '--col': DISTRICT_MAP.get(n.home)!.color } as React.CSSProperties}>
                <Arrow /><span className="tag">{n.name}</span><span className="say">{n.says}</span>
              </div>
            ))}
          </div>
          <canvas ref={trailRef} className="pg-trail" aria-hidden="true" />
          <div ref={playerRef} className="pg-player" aria-hidden="true"><Arrow /><span className="tag">You</span></div>
        </div>

        {/* HUD */}
        {mode.kind !== 'intro' && (
          <>
            <header className={`pg-top${mode.kind === 'read' ? ' reading' : ''}`}>
              <Link href="/" className="pg-pill">Exit game</Link>
              <div className="pg-group">
                {next && roaming && <button type="button" className="pg-pill" onClick={revealAll}>Skip the puzzles</button>}
                {mode.kind !== 'read' && <button type="button" className="pg-pill" aria-pressed={soundOn}
                  onClick={() => { setSound(!soundOn); setSoundOn(!soundOn); play('tick') }}>Sound {soundOn ? 'on' : 'off'}</button>}
              </div>
            </header>

            {roaming && (
              <div className="pg-bottom">
                {nearD ? (
                  <button type="button" className="pg-btn pg-act" onClick={() => open(nearD.id)}>
                    {done.includes(nearD.id) ? `Open ${nearD.label}` : `Fix the ${nearD.flaw}`}<kbd>E</kbd>
                  </button>
                ) : next ? (
                  <button type="button" className="pg-pill pg-guide" onClick={() => travel(next.id, false)}>
                    <span ref={guideRef}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M2 10h15m-6-6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
                    Go to {next.label}
                  </button>
                ) : null}
                <nav className="pg-levels" aria-label="Sections">
                  <span className="pg-pct"><b>{pct}%</b> designed</span>
                  {DISTRICTS.map(d => (
                    <button key={d.id} type="button" onClick={() => travel(d.id)} title={d.label}
                      aria-label={`${d.label}${done.includes(d.id) ? ', fixed' : ''}`}
                      className={`${done.includes(d.id) ? 'done' : ''}${near === d.id ? ' here' : ''}`} style={{ '--col': d.color } as React.CSSProperties}>
                      <b>{d.num}</b><span>{d.label}</span>
                    </button>
                  ))}
                </nav>
              </div>
            )}
          </>
        )}

        <AnimatePresence>
          {mode.kind === 'intro' && <Intro key="intro" started={done.length} onStart={start} onSkip={revealAll} />}
          {mode.kind === 'puzzle' && <PuzzleModal key={mode.id} id={mode.id} onSolve={solve} onClose={() => setMode({ kind: 'roam' })} />}
          {mode.kind === 'read' && (
            <Panel key={`read-${mode.id}`} id={mode.id} next={next} onClose={closePanel} onNext={() => (next ? travel(next.id) : closePanel())} />
          )}
          {mode.kind === 'win' && <Win key="win" onOpen={travel} onClose={() => setMode({ kind: 'roam' })} onRestart={restart} />}
        </AnimatePresence>
      </main>
    </MotionConfig>
  )
}

/* ── Pieces ──────────────────────────────────────────────────── */
const Arrow = () => (
  <svg viewBox="0 0 48 52" width="48" height="52"><path d="M5 4l12 42 9-17 18-6z" /></svg>
)

/** Selection-box frame used by every dialog */
function Frame({ tag, label, children, className = '' }: { tag: string; label: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  // Move focus into the dialog unless a control inside already took it
  useEffect(() => { if (!ref.current!.contains(document.activeElement)) ref.current!.focus({ preventScroll: true }) }, [])
  return (
    <motion.div className="pg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={`pg-frame ${className}`}
        initial={{ scale: 0.9, y: 24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
        <span className="pg-tag">{tag}</span>
        <i className="h tl" /><i className="h tr" /><i className="h bl" /><i className="h br" />
        <div className="pg-frame-in">{children}</div>
      </motion.div>
    </motion.div>
  )
}

function Intro({ started, onStart, onSkip }: { started: number; onStart: () => void; onSkip: () => void }) {
  const all = started === ALL.length
  return (
    <Frame tag="Kishan S. Patel" label="Start" className="intro">
      <h2>This world lost<br />its <em>design.</em></h2>
      <p>You’re the cursor. Visit seven buildings and fix one UX problem in each. Every fix brings back the colour, and a part of Kishan’s portfolio.</p>
      <div className="pg-keys">
        <span className="desk"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrow keys to move, or hold the mouse</span>
        <span className="touch">Hold anywhere to move. Tap a building to visit it.</span>
      </div>
      <div className="pg-actions">
        <button type="button" className="pg-btn" onClick={onStart} autoFocus>{all ? 'Explore the world' : started ? `Continue, ${started} of 7 fixed` : 'Start fixing'}</button>
        {!all && <button type="button" className="pg-btn ghost" onClick={onSkip}>Just show the work</button>}
      </div>
    </Frame>
  )
}

function PuzzleModal({ id, onSolve, onClose }: { id: string; onSolve: (id: string) => void; onClose: () => void }) {
  const d = DISTRICT_MAP.get(id)!, p = PUZZLES[id]
  const [solved, setSolved] = useState(false)
  useEffect(() => {
    if (!solved) return
    const t = setTimeout(() => onSolve(id), 1700)
    return () => clearTimeout(t)
  }, [solved, id, onSolve])
  return (
    <Frame tag={`${d.num} ${d.label}`} label={p.title} className="puzzle">
      <div className="pg-head">
        <div><h2>{p.title}</h2><p>{p.task}</p></div>
        <button type="button" className="pg-x" onClick={onClose} aria-label="Close puzzle">×</button>
      </div>
      <p.Play solved={solved} onSolve={() => setSolved(true)} />
      <div className="pg-foot" role="status">
        {solved
          ? <p className="pg-lesson"><b>Fixed.</b> {p.lesson}</p>
          : <button type="button" className="pg-text" onClick={() => onSolve(id)}>Skip and open {d.label}</button>}
      </div>
    </Frame>
  )
}

function Panel({ id, next, onClose, onNext }: { id: string; next: { label: string } | null; onClose: () => void; onNext: () => void }) {
  const d = DISTRICT_MAP.get(id)!
  const ref = useRef<HTMLElement>(null)
  useEffect(() => ref.current!.focus({ preventScroll: true }), [])
  return (
    <motion.aside ref={ref} className="pg-panel" role="dialog" aria-label={d.label} tabIndex={-1}
      style={{ '--col': d.color, '--tint': d.tint } as React.CSSProperties}
      initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}>
      <header><h2>{d.label}</h2><button type="button" className="pg-x" onClick={onClose} aria-label={`Close ${d.label}`}>×</button></header>
      <div className="pg-scroll"><SectionContent id={id} /></div>
      <footer>
        <button type="button" className="pg-btn ghost" onClick={onClose}>Back to the world</button>
        {next && <button type="button" className="pg-btn" onClick={onNext}>Next: {next.label}</button>}
      </footer>
    </motion.aside>
  )
}

const CONFETTI = Array.from({ length: 54 }, (_, i) => ({
  left: (i * 37) % 100, delay: ((i * 13) % 20) / 10, dur: 2.6 + ((i * 7) % 16) / 10,
  color: DISTRICTS[i % 7].color, round: i % 3 === 0,
}))
function Win({ onOpen, onClose, onRestart }: { onOpen: (id: string) => void; onClose: () => void; onRestart: () => void }) {
  return (
    <>
      <Frame tag="100% designed" label="World complete" className="intro">
        <h2>Shipped.<br /><em>Nice work.</em></h2>
        <p>Contrast, layout, touch targets, flow, focus, consistency and clear words. That’s the job, and Kishan does it for real products.</p>
        <div className="pg-actions">
          <button type="button" className="pg-btn" onClick={() => onOpen('contact')} autoFocus>Contact Kishan</button>
          <button type="button" className="pg-btn ghost" onClick={() => onOpen('work')}>See the work</button>
          <button type="button" className="pg-btn ghost" onClick={onClose}>Keep exploring</button>
        </div>
        <button type="button" className="pg-text" onClick={onRestart}>Play again from the start</button>
      </Frame>
      <motion.div className="pg-confetti" aria-hidden="true" exit={{ opacity: 0 }}>
        {CONFETTI.map((c, i) => <i key={i} style={{ left: `${c.left}%`, background: c.color, borderRadius: c.round ? '50%' : 3, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s` }} />)}
      </motion.div>
    </>
  )
}
