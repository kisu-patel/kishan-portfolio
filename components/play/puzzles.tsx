'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PROFILE, STEPS, TIMELINE } from '@/lib/content'
import { play } from './sound'

/**
 * Seven one-minute puzzles, one real UX principle each. Every puzzle works with mouse, touch and
 * keyboard, and calls onSolve() once. PuzzleModal in PlayGame.tsx supplies the frame and the skip button.
 */
interface PuzzleProps { onSolve: () => void; solved: boolean }

export const PUZZLES: Record<string, { title: string; task: string; lesson: string; Play: (p: PuzzleProps) => React.JSX.Element }> = {
  about: { title: 'Nobody can read this', task: 'Raise the contrast until the text passes 4.5 : 1.', lesson: '4.5 : 1 is the WCAG AA minimum for body text.', Play: Contrast },
  work: { title: 'The layout fell apart', task: 'Drag each block back to its outline.', lesson: 'Aligned edges let people scan instead of search.', Play: Align },
  services: { title: 'This button is too small to tap', task: 'Pull the corner until it is at least 44 × 44.', lesson: '44 × 44 is a comfortable size for a thumb.', Play: Target },
  process: { title: 'The user flow is unconnected', task: 'Tap the steps in the order a designer works.', lesson: 'Structure first, polish later. Fewer reworks.', Play: Flow },
  experience: { title: 'Too much is shouting at you', task: 'Close everything that blocks the content.', lesson: 'Every interruption costs attention. Remove most of them.', Play: Clutter },
  toolkit: { title: 'Four buttons broke the system', task: 'Find the buttons that don’t match and tap them.', lesson: 'One component, one look, everywhere.', Play: Consistency },
  contact: { title: 'This error helps nobody', task: 'Pick the message that tells people what to do.', lesson: 'A good error says how to fix the problem.', Play: Copy },
}

/** Fires onSolve once `ok` has stayed true for a moment, so a drag that passes through doesn't count. */
function useSettled(ok: boolean, onSolve: () => void, ms = 550) {
  const cb = useRef(onSolve)
  cb.current = onSolve
  useEffect(() => {
    if (!ok) return
    const t = setTimeout(() => cb.current(), ms)
    return () => clearTimeout(t)
  }, [ok, ms])
}

/* 1 ─ Contrast ─────────────────────────────────────────────────────────────── */
const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function Contrast({ onSolve, solved }: PuzzleProps) {
  const [v, setV] = useState(6)
  const from = [240, 241, 245], to = [20, 22, 43]
  const rgb = from.map((f, i) => Math.round(f + ((to[i] - f) * v) / 100))
  // Floor, not round: 4.46 must not be shown as a passing 4.5
  const ratio = Math.floor((1.05 / (lum(rgb) + 0.05)) * 10) / 10
  const ok = ratio >= 4.5
  useSettled(ok, onSolve, 700)
  return (
    <div className="pz-col">
      <div className="pz-stage pz-poster" style={{ color: `rgb(${rgb.join(',')})` }}>
        <strong>{PROFILE.name}</strong>
        <span>{PROFILE.role} at {PROFILE.company}</span>
      </div>
      <div className="pz-row">
        <input className="pz-range" type="range" min={0} max={100} value={v} disabled={solved} autoFocus
          aria-label="Text contrast" aria-valuetext={`${ratio} to 1`} onChange={e => setV(+e.target.value)} />
        <output className={`pz-badge${ok ? ' ok' : ''}`}>{ratio.toFixed(1)} : 1</output>
      </div>
    </div>
  )
}

/* 2 ─ Alignment ────────────────────────────────────────────────────────────── */
// Percentages of the board: slot x, y, w, h, then where the loose block starts
const BLOCKS = [
  { name: 'Header', s: [4, 6, 92, 16], from: [2, 74], rot: -7 },
  { name: 'Menu', s: [4, 28, 22, 66], from: [70, 12], rot: 9 },
  { name: 'Chart', s: [30, 28, 40, 66], from: [8, 4], rot: 6 },
  { name: 'List', s: [74, 28, 22, 66], from: [44, 22], rot: -12 },
]
function Align({ onSolve, solved }: PuzzleProps) {
  const board = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState(BLOCKS.map(b => ({ x: b.from[0], y: b.from[1], set: false })))
  const drag = useRef<{ i: number; px: number; py: number; x: number; y: number } | null>(null)
  useSettled(pos.every(p => p.set), onSolve, 350)

  const move = (i: number, x: number, y: number, snap: boolean) => {
    const [sx, sy] = BLOCKS[i].s
    const hit = snap && Math.hypot(x - sx, y - sy) < 11
    if (hit) play('tick')
    setPos(p => p.map((q, j) => (j === i ? (hit ? { x: sx, y: sy, set: true } : { x, y, set: false }) : q)))
  }
  const delta = (e: React.PointerEvent) => {
    const r = board.current!.getBoundingClientRect(), d = drag.current!
    return [d.x + ((e.clientX - d.px) / r.width) * 100, d.y + ((e.clientY - d.py) / r.height) * 100] as const
  }
  return (
    <div className="pz-stage pz-board" ref={board}>
      {BLOCKS.map((b, i) => (
        <div key={b.name} className="pz-slot" style={{ left: `${b.s[0]}%`, top: `${b.s[1]}%`, width: `${b.s[2]}%`, height: `${b.s[3]}%` }} />
      ))}
      {BLOCKS.map((b, i) => (
        <button key={b.name} type="button" className={`pz-block b${i}${pos[i].set ? ' set' : ''}`} disabled={solved || pos[i].set}
          aria-label={`${b.name} block. Use the arrow keys to move it to its outline.`}
          style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%`, width: `${b.s[2]}%`, height: `${b.s[3]}%`, transform: pos[i].set ? 'none' : `rotate(${b.rot}deg)` }}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { i, px: e.clientX, py: e.clientY, x: pos[i].x, y: pos[i].y } }}
          onPointerMove={e => { if (drag.current?.i === i) { const [x, y] = delta(e); move(i, x, y, false) } }}
          onPointerUp={e => { if (drag.current?.i === i) { const [x, y] = delta(e); drag.current = null; move(i, x, y, true) } }}
          onPointerCancel={() => { drag.current = null }}
          onKeyDown={e => {
            const k = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]
            if (k) { e.preventDefault(); move(i, pos[i].x + k[0], pos[i].y + k[1], true) }
          }}>
          {b.name}
        </button>
      ))}
    </div>
  )
}

/* 3 ─ Touch target ─────────────────────────────────────────────────────────── */
function Target({ onSolve, solved }: PuzzleProps) {
  const [size, setSize] = useState({ w: 30, h: 14 })
  const [held, setHeld] = useState(false)
  const start = useRef({ px: 0, py: 0, w: 0, h: 0 })
  const ok = size.w >= 44 && size.h >= 44
  useSettled(ok && !held, onSolve)
  const clamp = (w: number, h: number) => setSize({ w: Math.round(Math.min(220, Math.max(20, w))), h: Math.round(Math.min(110, Math.max(12, h))) })
  return (
    <div className="pz-col">
      <div className="pz-stage pz-target">
        <div className="pz-thumb" aria-hidden="true" />
        <div className={`pz-tiny${ok ? ' ok' : ''}`} style={{ width: size.w, height: size.h }}>
          <span style={{ fontSize: Math.min(24, Math.max(7, size.h * 0.42)) }}>Hire</span>
          <button type="button" className="pz-handle" disabled={solved} aria-label={`Resize the button, now ${size.w} by ${size.h}. Use the arrow keys.`}
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); start.current = { px: e.clientX, py: e.clientY, ...size } }}
            onPointerMove={e => { if (held) clamp(start.current.w + (e.clientX - start.current.px) * 2, start.current.h + (e.clientY - start.current.py) * 2) }}
            onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}
            onKeyDown={e => {
              const k = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key]
              if (k) { e.preventDefault(); clamp(size.w + k[0], size.h + k[1]) }
            }} />
        </div>
      </div>
      <output className={`pz-badge${ok ? ' ok' : ''}`}>{size.w} × {size.h}</output>
    </div>
  )
}

/* 4 ─ User flow ────────────────────────────────────────────────────────────── */
const NODE_POS = [[25, 22], [77, 16], [48, 50], [23, 82], [77, 82]]
const NODE_ORDER = [2, 0, 4, 1, 3] // where each step sits, so the answer isn't just left to right
function Flow({ onSolve, solved }: PuzzleProps) {
  const [linked, setLinked] = useState(0)
  const [wrong, setWrong] = useState<number | null>(null)
  useSettled(linked === STEPS.length, onSolve, 450)
  const at = (i: number) => NODE_POS[NODE_ORDER[i]]
  return (
    <div className="pz-col">
      <div className="pz-stage pz-flow">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {STEPS.slice(1, linked).map((_, i) => {
            const [x1, y1] = at(i), [x2, y2] = at(i + 1)
            return <motion.path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} vectorEffect="non-scaling-stroke" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
          })}
        </svg>
        {STEPS.map((s, i) => (
          <button key={s.label} type="button" disabled={solved || i < linked}
            className={`pz-node${i < linked ? ' on' : ''}${wrong === i ? ' wrong' : ''}`}
            style={{ left: `${at(i)[0]}%`, top: `${at(i)[1]}%` }} onAnimationEnd={() => setWrong(null)}
            onClick={() => { if (i === linked) { play('tick'); setWrong(null); setLinked(linked + 1) } else { play('wrong'); setWrong(i) } }}>
            {i < linked && <b>{i + 1}</b>}{s.label}
          </button>
        ))}
      </div>
      <p className="pz-hint" role="status">{linked === 0 ? 'What do you do before you draw anything?' : linked < STEPS.length ? `Connected ${linked} of ${STEPS.length}. Next: “${STEPS[linked].focus.toLowerCase()}”.` : 'The flow works.'}</p>
    </div>
  )
}

/* 5 ─ Clutter ──────────────────────────────────────────────────────────────── */
const POPUPS = [
  { t: 'We value your cookies', b: 'Accept all 1,204', x: 3, y: 60, c: 0 },
  { t: 'Wait! Join our newsletter', b: 'Yes, email me daily', x: 40, y: 8, c: 1 },
  { t: 'Rate this page', b: 'Rate it 5 stars', x: 4, y: 12, c: 2 },
  { t: 'Turn on notifications?', b: 'Allow forever', x: 46, y: 56, c: 3 },
  { t: 'Spin to win 2% off', b: 'Spin the wheel', x: 24, y: 33, c: 4 },
]
function Clutter({ onSolve, solved }: PuzzleProps) {
  const [open, setOpen] = useState(POPUPS.map((_, i) => i))
  const [dodged, setDodged] = useState(false)
  const [nag, setNag] = useState('')
  useSettled(open.length === 0, onSolve, 500)
  return (
    <div className="pz-col">
      <div className="pz-stage pz-clutter">
        <ul aria-hidden={open.length > 0}>
          {TIMELINE.map(t => <li key={t.role}><b>{t.role}</b><span>{t.period}</span></li>)}
        </ul>
        <AnimatePresence>
          {open.map(i => {
            const p = POPUPS[i], runs = i === 4 && dodged
            return (
              <motion.div key={i} className={`pz-pop c${p.c}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}
                animate={{ x: runs ? '38%' : 0, y: runs ? '-52%' : 0, scale: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                <button type="button" className="x" aria-label={`Close “${p.t}”`} disabled={solved}
                  onClick={() => {
                    if (i === 4 && !dodged) { play('wrong'); setDodged(true); setNag('Sneaky. That one moved. Try again.'); return }
                    play('tick'); setNag(''); setOpen(o => o.filter(k => k !== i))
                  }}>×</button>
                <b>{p.t}</b>
                <button type="button" className="cta" onClick={() => { play('wrong'); setNag('That is what they want. Look for the ×.') }}>{p.b}</button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      <p className="pz-hint" role="status">{nag || (open.length ? `${open.length} left to close.` : 'Now you can read it.')}</p>
    </div>
  )
}

/* 6 ─ Consistency ──────────────────────────────────────────────────────────── */
const ODD: Record<number, string> = { 2: 'odd-radius', 5: 'odd-color', 7: 'odd-weight', 10: 'odd-shadow' }
function Consistency({ onSolve, solved }: PuzzleProps) {
  const [fixed, setFixed] = useState<number[]>([])
  const [msg, setMsg] = useState('')
  useSettled(fixed.length === 4, onSolve, 450)
  return (
    <div className="pz-col">
      <div className="pz-stage pz-kit">
        {Array.from({ length: 12 }, (_, i) => (
          <button key={i} type="button" disabled={solved} className={`pz-kitbtn ${ODD[i] && !fixed.includes(i) ? ODD[i] : ''}`}
            onClick={() => {
              if (ODD[i] && !fixed.includes(i)) { play('tick'); setMsg(''); setFixed(f => [...f, i]) }
              else { play('wrong'); setMsg('That one already follows the system.') }
            }}>Save</button>
        ))}
      </div>
      <p className="pz-hint" role="status">{msg || `${4 - fixed.length} left. Check corners, colour, text and outline.`}</p>
    </div>
  )
}

/* 7 ─ Error copy ───────────────────────────────────────────────────────────── */
const MESSAGES = [
  { t: 'Error 0x5F: invalid input', why: 'True, but only a machine would understand it.' },
  { t: 'Enter an email like name@company.com', why: '' },
  { t: 'Oops! Something went wrong', why: 'Friendly, but it doesn’t say what to do next.' },
]
function Copy({ onSolve, solved }: PuzzleProps) {
  const [pick, setPick] = useState<number | null>(null)
  useSettled(pick === 1, onSolve, 500)
  return (
    <div className="pz-col">
      <div className="pz-stage pz-form">
        <span className="lbl">Email</span>
        <span className={`fld${pick === 1 ? ' ok' : ''}`}>kishan@@mail</span>
        <span className={`err${pick === 1 ? ' ok' : ''}`}>{pick === null ? 'ERR_FIELD_NULL_7' : MESSAGES[pick].t}</span>
      </div>
      <div className="pz-options">
        {MESSAGES.map((m, i) => (
          <button key={m.t} type="button" className={`pz-opt${pick === i ? (i === 1 ? ' right' : ' bad') : ''}`} disabled={solved}
            onClick={() => { play(i === 1 ? 'tick' : 'wrong'); setPick(i) }}>{m.t}</button>
        ))}
      </div>
      <p className="pz-hint" role="status">{pick !== null ? MESSAGES[pick].why : ''}</p>
    </div>
  )
}
