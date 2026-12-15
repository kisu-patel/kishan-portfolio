'use client'

/**
 * Blueprint layout — the desktop UI for the Nebula skin. Instead of the pan/zoom film strip,
 * the portfolio becomes one long "technical drawing sheet": sticky mono nav, edge rulers,
 * a grid paper background, oversized Archivo headlines and a journey timeline.
 *
 * Reads the shared content from lib/content.ts (same as the mobile reel) and the Work body from
 * WorkShowcase. Colours are theme variables only, so it follows Nebula light / dark.
 * Mounted by app/page.tsx when skin === 'nebula' on desktop.
 */

import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useMotionValueEvent } from 'framer-motion'
import {
  SECTIONS, PROFILE, STATS, SPECS, CURRENT_ROLE, SERVICES, STEPS, TIMELINE,
  SKILL_DOMAINS, TOOLS, METHODS, AI_TOOLS, CONTACT_LINKS, CONTACT_BLURB, PROJECTS,
} from '@/lib/content'
import WorkShowcase from '@/components/WorkShowcase'
import SkinToggle from '@/components/SkinToggle'
import ThemeToggle from '@/components/ThemeToggle'
import { useSkin } from '@/hooks/useTheme'
import { asset, sendViaEmail } from '@/lib/site'

// ── tokens ────────────────────────────────────────────────────────────────────
const INK = 'var(--c-f2ede6)'
const INK_2 = 'var(--c-7a766f)'
const INK_3 = 'var(--c-585450)'
const ACCENT = 'var(--c-c8a96e)'
const PAPER = 'var(--c-0f0f0f)'
const PAGE = 'var(--c-161616)'
const line = (a: number) => `rgba(var(--rgb-c8a96e), ${a})`
const inkA = (a: number) => `rgba(var(--rgb-f2ede6), ${a})`
const MONO = "var(--font-mono), 'JetBrains Mono', ui-monospace, monospace"
const DISPLAY = 'var(--font-display)'
const EASE = [0.16, 1, 0.3, 1] as const
const GUTTER = 64 // room for the rulers
const CUT = (c = 10) => `polygon(0 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% 100%, 0 100%)`

const mono = (size = 11, extra: CSSProperties = {}): CSSProperties => ({
  fontFamily: MONO, fontSize: size, letterSpacing: '0.14em', textTransform: 'uppercase', ...extra,
})

// ── small pieces ──────────────────────────────────────────────────────────────
function SectionTag({ n, label }: { n: string; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ ...mono(11, { letterSpacing: '0.08em' }), background: INK, color: PAPER, padding: '4px 9px 4px 8px', clipPath: CUT(6) }}>{n}</span>
      <span style={mono(11, { color: INK })}>{label}</span>
    </div>
  )
}

function Reveal({ children, delay = 0, y = 24, style }: { children: ReactNode; delay?: number; y?: number; style?: CSSProperties }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      style={style}
    >{children}</motion.div>
  )
}

/** Oversized uppercase headline with the trailing accent square. */
function Headline({ lines, size = 'clamp(56px, 7.6vw, 132px)' }: { lines: string[]; size?: string }) {
  return (
    <h2 style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 0.9, letterSpacing: '-0.035em', textTransform: 'uppercase', color: INK, margin: 0 }}>
      {lines.map((l, i) => (
        <motion.span key={l} style={{ display: 'block' }}
          initial={{ opacity: 0, y: '0.4em' }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.08 * i, ease: EASE }}>
          {l}
          {i === lines.length - 1 && (
            <span aria-hidden style={{ display: 'inline-block', width: '0.16em', height: '0.16em', background: ACCENT, marginLeft: '0.04em', verticalAlign: 'baseline' }} />
          )}
        </motion.span>
      ))}
    </h2>
  )
}

function Clock() {
  const [t, setT] = useState('')
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }))
    f()
    const id = setInterval(f, 15_000)
    return () => clearInterval(id)
  }, [])
  return <>{t}</>
}

function Btn({ children, href, onClick, solid }: { children: ReactNode; href?: string; onClick?: () => void; solid?: boolean }) {
  const style: CSSProperties = {
    ...mono(11, { letterSpacing: '0.16em' }), display: 'inline-flex', alignItems: 'center', gap: 10,
    padding: '10px 16px 10px 10px', cursor: 'pointer', textDecoration: 'none',
    border: `1px solid ${INK}`, color: solid ? PAPER : INK, background: solid ? INK : 'transparent',
  }
  const inner = (
    <>
      <span aria-hidden style={{ width: 22, height: 22, borderRadius: '50%', border: `1px solid ${solid ? PAPER : INK}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, lineHeight: 1 }}>+</span>
      {children}
    </>
  )
  return href
    ? <motion.a href={href} target={href.startsWith('http') || href.endsWith('/') ? '_blank' : undefined} rel="noopener noreferrer" style={style} whileHover={{ y: -2 }}>{inner}</motion.a>
    : <motion.button type="button" onClick={onClick} style={{ ...style, fontFamily: MONO }} whileHover={{ y: -2 }}>{inner}</motion.button>
}

// ── frame: rulers, grid paper, side label ─────────────────────────────────────
function Rulers({ progress, sectionIdx }: { progress: number; sectionIdx: number }) {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
  return (
    <>
      {/* left ruler: one letter per section */}
      <div aria-hidden style={{ position: 'fixed', left: 0, top: 56, bottom: 22, width: 22, zIndex: 30, borderRight: `1px solid ${line(0.12)}`, background: PAGE,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-around', alignItems: 'center' }}>
        {letters.map((l, i) => (
          <div key={l} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34 }}>
            <span style={mono(9, { letterSpacing: 0, color: i === sectionIdx ? ACCENT : INK_3, fontWeight: i === sectionIdx ? 700 : 400 })}>{l}</span>
            <span style={{ width: i === sectionIdx ? 10 : 6, height: 1, background: i === sectionIdx ? ACCENT : line(0.35) }} />
          </div>
        ))}
        <motion.span style={{ position: 'absolute', left: 0, width: 3, height: 26, background: INK, top: `calc(${progress * 100}% - 13px)` }} />
      </div>

      {/* bottom ruler: numbered major ticks + minor ticks + progress marker */}
      <div aria-hidden style={{ position: 'fixed', left: 22, right: 0, bottom: 0, height: 22, zIndex: 30, borderTop: `1px solid ${line(0.12)}`, background: PAGE,
        backgroundImage: `linear-gradient(90deg, ${line(0.3)} 1px, transparent 1px)`, backgroundSize: '1.5625% 6px', backgroundRepeat: 'repeat-x', backgroundPosition: '0 0' }}>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} style={{ position: 'absolute', left: `${(i + 0.5) * 12.5}%`, top: 6, ...mono(9, { letterSpacing: 0, color: INK_3 }) }}>{i + 1}</span>
        ))}
        <span style={{ position: 'absolute', left: `calc(${progress * 100}% - 16px)`, top: 0, width: 32, height: 4, background: INK, transition: 'left 0.1s linear' }} />
      </div>

      {/* right side: rotated sheet label */}
      <div aria-hidden style={{ position: 'fixed', right: 14, top: '50%', zIndex: 30, transform: 'translateY(-50%)', writingMode: 'vertical-rl', whiteSpace: 'nowrap', ...mono(9, { color: INK_3, letterSpacing: '0.2em' }) }}>
        <span style={{ color: ACCENT, fontWeight: 700 }}>KISHAN</span>&nbsp;&nbsp;SHEET {String(sectionIdx + 1).padStart(2, '0')} / {String(SECTIONS.length).padStart(2, '0')} · {SECTIONS[sectionIdx]?.label}
      </div>
    </>
  )
}

// ── sections ──────────────────────────────────────────────────────────────────
function Hero() {
  return (
    <div style={{ position: 'relative', minHeight: 'calc(100vh - 56px)', display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(0, 1fr)', gap: 48, paddingTop: 36, paddingBottom: 72 }}>
      {/* giant outlined letters behind the headline */}
      <svg aria-hidden viewBox="0 0 1180 720" preserveAspectRatio="xMinYMid meet"
        style={{ position: 'absolute', left: '24%', top: 40, height: 'calc(100% - 90px)', width: '38%', zIndex: 0, overflow: 'visible' }}>
        <text x="0" y="640" textLength="1180" lengthAdjust="spacingAndGlyphs"
          style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 820, letterSpacing: '-0.04em' }}
          fill={PAPER} fillOpacity={0.7} stroke={ACCENT} strokeOpacity={0.6} strokeWidth={2.2}>UX</text>
      </svg>

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column' }}>
        <SectionTag n="01" label="About" />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', padding: '48px 0' }}>
          <Headline lines={['Designing', 'clarity for', 'complex data.']} />
        </div>
        <Reveal delay={0.3}>
          <p style={{ fontSize: 19, lineHeight: 1.55, color: INK, maxWidth: 560, margin: 0 }}>
            I&apos;m {PROFILE.name}, a {PROFILE.role.toLowerCase()} in Ahmedabad. {CURRENT_ROLE.blurb.split('.')[0]}, shaping enterprise monitoring for teams who live in their dashboards.
          </p>
          <p style={mono(11, { color: INK, marginTop: 22 })}>Open to product design roles · remote or relocation</p>
        </Reveal>
      </div>

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 22 }}>
        <p style={mono(11, { color: INK_2, letterSpacing: '0.18em' })}>23.02°N 72.57°E · Ahmedabad · <Clock /> IST</p>
        <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
          style={{ position: 'relative', width: '100%', maxWidth: 420, aspectRatio: '4 / 5', marginTop: 24 }}>
          <div style={{ position: 'absolute', inset: 0, clipPath: 'polygon(0 6%, 4% 0, 70% 0, 75% 3%, 100% 3%, 100% 100%, 0 100%)', background: INK }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(PROFILE.photo)} alt={PROFILE.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          </div>
          <span aria-hidden style={{ position: 'absolute', left: -14, bottom: -14, width: 28, height: 28, borderLeft: `1px solid ${INK}`, borderBottom: `1px solid ${INK}` }} />
          <span aria-hidden style={{ position: 'absolute', right: -14, top: '3%', width: 28, height: 28, marginTop: -14, borderRight: `1px solid ${INK}`, borderTop: `1px solid ${INK}` }} />
        </motion.div>
        {/* stat readout */}
        <div style={{ width: '100%', maxWidth: 420, border: `1px solid ${line(0.25)}`, background: PAPER, marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: `1px dashed ${line(0.25)}`, ...mono(9, { color: INK_2 }) }}>
            <span><span style={{ background: INK, color: PAPER, padding: '1px 5px', marginRight: 8 }}>Query</span>&gt; show the numbers</span>
            <span>Live</span>
          </div>
          {STATS.map((s, i) => (
            <div key={s.label} style={{ display: 'grid', gridTemplateColumns: '26px 1fr auto', alignItems: 'center', padding: '8px 12px', gap: 8 }}>
              <span style={mono(9, { color: INK_3, letterSpacing: 0 })}>0{i + 1}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: INK }}>{s.val}{s.suffix} {s.label.toLowerCase()}</span>
              <span style={mono(9, { color: ACCENT, letterSpacing: 0 })}>{s.unit}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ position: 'absolute', left: '50%', bottom: 14, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <span style={mono(10, { color: INK })}>Scroll</span>
        <motion.span animate={{ scaleY: [0.3, 1, 0.3] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ width: 1, height: 36, background: INK, transformOrigin: 'top' }} />
      </div>
    </div>
  )
}

function SectionHead({ n, label, title, meta }: { n: string; label: string; title: string[]; meta?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 32, marginBottom: 48 }}>
      <div>
        <SectionTag n={n} label={label} />
        <div style={{ marginTop: 28 }}><Headline lines={title} size="clamp(44px, 5.4vw, 92px)" /></div>
      </div>
      {meta && <div style={{ textAlign: 'right', ...mono(11, { color: INK_2, lineHeight: 1.9 }) }}>{meta}</div>}
    </div>
  )
}

function Work() {
  return (
    <>
      <SectionHead n="02" label="Work" title={['Selected', 'work']}
        meta={<>{String(PROJECTS.length).padStart(2, '0')} projects<br />research → ship</>} />
      <Reveal>
        <div style={{ position: 'relative', height: 'min(820px, calc(100vh - 120px))', display: 'flex', border: `1px solid ${line(0.25)}`, background: PAPER, padding: 32 }}>
          <span aria-hidden style={{ position: 'absolute', top: -1, left: 24, ...mono(9, { color: PAPER, background: INK, padding: '2px 8px', transform: 'translateY(-100%)' }) }}>Case files</span>
          <WorkShowcase />
        </div>
      </Reveal>
    </>
  )
}

function Services() {
  return (
    <>
      <SectionHead n="03" label="Services" title={['What I', 'design']} meta={<>Enterprise · SaaS<br />data-heavy products</>} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', borderTop: `1px solid ${INK}`, borderLeft: `1px solid ${line(0.2)}` }}>
        {SERVICES.map((s, i) => (
          <Reveal key={s.num} delay={i * 0.08}>
            <motion.div whileHover="hover" initial="rest" animate="rest"
              style={{ position: 'relative', height: '100%', minHeight: 380, padding: '26px 24px 28px', borderRight: `1px solid ${line(0.2)}`, borderBottom: `1px solid ${line(0.2)}`, background: PAPER, display: 'flex', flexDirection: 'column', gap: 16, overflow: 'hidden' }}>
              <motion.span variants={{ rest: { scaleY: 0 }, hover: { scaleY: 1 } }} transition={{ duration: 0.35, ease: EASE }}
                style={{ position: 'absolute', inset: 0, background: line(0.06), transformOrigin: 'bottom', zIndex: 0 }} />
              <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', ...mono(10, { color: INK_2 }) }}>
                <span>{s.num}</span><span style={{ color: ACCENT }}>●</span>
              </div>
              <h3 style={{ position: 'relative', fontFamily: DISPLAY, fontWeight: 800, fontSize: 28, lineHeight: 1, letterSpacing: '-0.02em', color: INK, margin: '18px 0 0' }}>{s.title}</h3>
              <p style={{ position: 'relative', ...mono(9, { color: ACCENT }) }}>{s.focus}</p>
              <p style={{ position: 'relative', fontSize: 14, lineHeight: 1.65, color: INK_2, flex: 1 }}>{s.description}</p>
              <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {s.deliverables.map(d => <span key={d} style={{ ...mono(9, { color: INK, letterSpacing: '0.08em' }), border: `1px solid ${line(0.35)}`, padding: '4px 7px' }}>{d}</span>)}
              </div>
            </motion.div>
          </Reveal>
        ))}
      </div>
    </>
  )
}

function Process() {
  return (
    <>
      <SectionHead n="04" label="Process" title={['How I', 'work']} meta={<>{STEPS.length} stages<br />structure first</>} />
      <div style={{ position: 'relative' }}>
        <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: 9, height: 1, background: INK }} />
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))`, gap: 28 }}>
          {STEPS.map((s, i) => (
            <Reveal key={s.number} delay={i * 0.08}>
              <span style={{ display: 'block', width: 19, height: 19, borderRadius: '50%', border: `1.5px solid ${INK}`, background: i === STEPS.length - 1 ? ACCENT : PAPER, position: 'relative', zIndex: 1 }} />
              <p style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, lineHeight: 1, letterSpacing: '-0.04em', color: INK, margin: '26px 0 6px' }}>{s.number}</p>
              <p style={mono(9, { color: ACCENT })}>{s.focus}</p>
              <h3 style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 22, lineHeight: 1.1, letterSpacing: '-0.01em', color: INK, margin: '10px 0 12px' }}>{s.label}</h3>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: INK_2 }}>{s.description}</p>
              <p style={{ ...mono(9, { color: INK, letterSpacing: '0.1em' }), marginTop: 16, paddingTop: 12, borderTop: `1px dashed ${line(0.35)}` }}>↳ {s.output}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </>
  )
}

/**
 * Journey timeline, scroll-driven: the section pins under the nav while vertical scroll moves the
 * track sideways. The big year, the flag and the filled rail follow whichever card is in focus.
 */
const ScrollRootCtx = createContext<RefObject<HTMLDivElement | null> | null>(null)

const CARD_W = 'clamp(360px, 30vw, 520px)'   // one stop on the track
const STEP_VH = 70                              // vertical scroll spent per stop

function Journey() {
  const items = useMemo(() => [...TIMELINE].reverse(), [])
  const n = items.length
  const rootRef = useContext(ScrollRootCtx)
  const wrapRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [maxShift, setMaxShift] = useState(0)
  const [active, setActive] = useState(0)

  // layoutEffect:false — the scroll container's ref lives in the parent and is only attached after
  // this child's layout effects run; with the default, Framer falls back to window scroll (never moves).
  const { scrollYProgress } = useScroll({ container: rootRef ?? undefined, target: wrapRef, offset: ['start start', 'end end'], layoutEffect: false })
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 })
  const x = useTransform(smooth, v => -v * maxShift)
  useMotionValueEvent(scrollYProgress, 'change', v => setActive(Math.min(n - 1, Math.max(0, Math.round(v * (n - 1))))))

  // how far the track has to travel so the last card lands where the first one started
  useEffect(() => {
    const measure = () => {
      const view = viewRef.current, track = trackRef.current
      if (!view || !track) return
      const first = track.children[0] as HTMLElement | undefined
      const last = track.children[n - 1] as HTMLElement | undefined
      if (first && last) setMaxShift(last.offsetLeft - first.offsetLeft)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [n])

  /** Scroll the page so card i is the one in focus. */
  const goTo = (i: number) => {
    const root = rootRef?.current, wrap = wrapRef.current
    if (!root || !wrap) return
    const span = wrap.offsetHeight - root.clientHeight
    const top = wrap.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop
    root.scrollTo({ top: top + (span * i) / Math.max(1, n - 1), behavior: 'smooth' })
  }

  const year = (p: string) => (p.match(/\d{4}/) ?? [''])[0]
  const end = (p: string) => (/present/i.test(p) ? 'Now' : (p.match(/\d{4}/g) ?? []).slice(-1)[0] ?? '')
  const kind = (t: string) => (t === 'Education' ? 'learn' : t === 'Full-time' ? 'ship' : 'build')
  const cur = items[active]

  return (
    <div ref={wrapRef} style={{ position: 'relative', height: `calc(100vh + ${(n - 1) * STEP_VH}vh)`, margin: `0 -${GUTTER}px` }}>
      <div ref={viewRef} style={{ position: 'sticky', top: 56, height: 'calc(100vh - 78px)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* header: big year + counter/legend */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: `28px ${GUTTER}px 0` }}>
          <div>
            <p style={mono(11, { color: INK })}>Experience <span style={{ color: INK_2, marginLeft: 8 }}>{year(items[0].period)} — now</span></p>
            <div style={{ position: 'relative', height: 'clamp(110px, 14vw, 220px)', overflow: 'hidden' }}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p key={year(cur.period)} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.55, ease: EASE }}
                  style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 'clamp(110px, 14vw, 220px)', lineHeight: 1, letterSpacing: '-0.05em', color: INK, margin: 0 }}>
                  {year(cur.period)}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12, paddingTop: 70 }}>
            <p style={mono(11, { color: INK })}><span style={{ color: ACCENT }}>{String(active + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}</p>
            <p style={mono(10, { color: INK_2 })}>{cur.type}</p>
            <div style={{ display: 'flex', gap: 16, ...mono(10, { color: INK }) }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Node kind="learn" small />Learn</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Node kind="build" small />Build</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Node kind="ship" small />Ship</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['←', '→'] as const).map((a, i) => (
                <button key={a} type="button" aria-label={i ? 'Next' : 'Previous'} onClick={() => goTo(Math.min(n - 1, Math.max(0, active + (i ? 1 : -1))))}
                  style={{ width: 34, height: 30, border: `1px solid ${INK}`, background: 'transparent', color: INK, cursor: 'pointer', fontFamily: MONO }}>{a}</button>
              ))}
            </div>
          </div>
        </div>

        {/* moving track: rail + nodes + cards travel together */}
        <div style={{ position: 'relative', flex: 1, minHeight: 0, marginTop: 18 }}>
          {/* fixed "now" marker the cards pass under */}
          <div aria-hidden style={{ position: 'absolute', left: `calc(${GUTTER}px + 18vw)`, top: 44, bottom: 24, width: 1, background: ACCENT, zIndex: 2 }} />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={cur.period} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}
              style={{ position: 'absolute', left: `calc(${GUTTER}px + 18vw)`, top: 8, transform: 'translateX(-50%)', zIndex: 3, ...mono(10, { letterSpacing: '0.08em', color: 'var(--t-0d0d0d)', background: ACCENT, padding: '4px 9px', whiteSpace: 'nowrap' }) }}>
              {year(cur.period)} — {end(cur.period)}
            </motion.span>
          </AnimatePresence>
          {/* rail: dotted ahead, solid behind the marker */}
          <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: 44, borderTop: `1.5px dotted ${line(0.55)}` }} />
          <motion.div aria-hidden style={{ position: 'absolute', left: 0, top: 43, height: 2, background: INK, width: `calc(${GUTTER}px + 18vw)` }} />

          <motion.div ref={trackRef} style={{ x, position: 'absolute', top: 0, bottom: 0, left: `calc(${GUTTER}px + 18vw - 26px)`, display: 'flex', alignItems: 'stretch' }}>
            {items.map((it, i) => {
              const on = i === active
              return (
                <div key={it.role} style={{ position: 'relative', width: CARD_W, flexShrink: 0, paddingRight: 48 }}>
                  {/* node on the rail */}
                  <button type="button" onClick={() => goTo(i)} aria-label={`${it.role}, ${it.period}`}
                    style={{ position: 'absolute', left: 26, top: 44, transform: 'translate(-50%, -50%)', background: 'transparent', border: 'none', padding: 10, cursor: 'pointer', zIndex: 4 }}>
                    <motion.span animate={{ scale: on ? 1.4 : 1 }} transition={{ duration: 0.3 }}
                      style={{ display: 'flex', borderRadius: '50%', boxShadow: on ? `0 0 0 7px ${line(0.14)}` : 'none' }}>
                      <Node kind={kind(it.type)} />
                    </motion.span>
                  </button>
                  {/* drop line from node to card */}
                  <span aria-hidden style={{ position: 'absolute', left: 26, top: 56, height: 54, width: 1, background: line(on ? 0.6 : 0.25) }} />
                  <motion.div onClick={() => goTo(i)} animate={{ opacity: on ? 1 : 0.35 }} transition={{ duration: 0.4 }}
                    style={{ cursor: 'pointer', margin: '110px 0 0 26px', paddingLeft: 22, borderLeft: `1px solid ${on ? INK : line(0.2)}`, paddingBottom: 12 }}>
                    <p style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 32, letterSpacing: '-0.02em', color: INK, margin: 0 }}>
                      {year(it.period)} <span style={{ color: ACCENT }}>→</span> {end(it.period)}
                    </p>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '10px 0 16px' }}>
                      <span style={{ ...mono(9, { color: kind(it.type) === 'learn' ? INK : PAPER }), border: `1px solid ${kind(it.type) === 'ship' ? ACCENT : INK}`, background: kind(it.type) === 'learn' ? 'transparent' : kind(it.type) === 'ship' ? ACCENT : INK, padding: '3px 7px' }}>{kind(it.type)}</span>
                      <span style={mono(9, { color: INK_2 })}>{it.type}</span>
                    </div>
                    <h3 style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 'clamp(28px, 2.4vw, 38px)', lineHeight: 1.02, letterSpacing: '-0.025em', color: INK, margin: 0 }}>{it.role}</h3>
                    <p style={mono(10, { color: INK_2, marginTop: 10, lineHeight: 1.6 })}>{it.company}</p>
                    <ul style={{ listStyle: 'none', margin: '18px 0 0', display: 'flex', flexDirection: 'column', gap: 8, borderTop: `1px dashed ${line(0.3)}`, padding: '16px 0 0' }}>
                      {it.bullets.map(b => <li key={b} style={{ fontSize: 14.5, lineHeight: 1.55, color: INK }}>{b}</li>)}
                    </ul>
                  </motion.div>
                </div>
              )
            })}
            {/* runway so the last card can reach the marker */}
            <div aria-hidden style={{ width: '60vw', flexShrink: 0 }} />
          </motion.div>
        </div>
        <p style={{ position: 'absolute', left: GUTTER, bottom: 10, ...mono(9, { color: INK_3 }) }}>Scroll ↓ to move through time</p>
      </div>
    </div>
  )
}

function Node({ kind, small }: { kind: 'learn' | 'build' | 'ship'; small?: boolean }) {
  const d = small ? 9 : 16
  return (
    <span style={{ display: 'inline-block', width: d, height: d, borderRadius: '50%',
      border: `${small ? 1.5 : 2}px solid ${kind === 'ship' ? ACCENT : INK}`,
      background: kind === 'learn' ? PAPER : kind === 'ship' ? ACCENT : INK }} />
  )
}

function Toolkit() {
  return (
    <>
      <SectionHead n="06" label="Toolkit" title={['Skills &', 'tools']} meta={<>{SPECS.length} specialisations<br />{TOOLS.length} core tools</>} />
      <div style={{ borderTop: `1px solid ${INK}` }}>
        {SKILL_DOMAINS.map((d, i) => (
          <Reveal key={d.area} delay={i * 0.06}>
            <div style={{ display: 'grid', gridTemplateColumns: '60px 300px 1fr', alignItems: 'center', gap: 24, padding: '24px 0', borderBottom: `1px solid ${line(0.2)}` }}>
              <span style={mono(11, { color: INK_3 })}>0{i + 1}</span>
              <div>
                <h3 style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 24, letterSpacing: '-0.02em', color: INK, margin: 0 }}>{d.area}</h3>
                <p style={mono(9, { color: ACCENT, marginTop: 6 })}>{d.note}</p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {d.skills.map(s => <span key={s} style={{ fontSize: 13, color: INK, border: `1px solid ${line(0.3)}`, background: PAPER, padding: '6px 10px' }}>{s}</span>)}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 24, marginTop: 36 }}>
        {[['Tools', TOOLS], ['Methods', METHODS], ['AI', AI_TOOLS.map(a => a.name)]].map(([label, list]) => (
          <div key={label as string} style={{ border: `1px solid ${line(0.25)}`, background: PAPER, padding: '16px 18px' }}>
            <p style={mono(9, { color: INK_2, marginBottom: 12 })}>{label as string}</p>
            <p style={{ fontSize: 15, lineHeight: 1.7, color: INK }}>{(list as string[]).join('  ·  ')}</p>
          </div>
        ))}
      </div>
    </>
  )
}

function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [sent, setSent] = useState(false)
  const field: CSSProperties = { width: '100%', background: 'transparent', border: 'none', borderBottom: `1px solid ${line(0.35)}`, padding: '12px 0', fontSize: 16, color: INK, outline: 'none', fontFamily: 'inherit' }
  return (
    <>
      <SectionTag n="07" label="Contact" />
      <div style={{ margin: '40px 0 56px' }}><Headline lines={["Let's build", 'something', 'clear.']} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 64 }}>
        <div>
          <p style={{ fontSize: 18, lineHeight: 1.6, color: INK, maxWidth: 520 }}>{CONTACT_BLURB}</p>
          <div style={{ marginTop: 32, borderTop: `1px solid ${INK}` }}>
            {CONTACT_LINKS.map(c => (
              <motion.a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" whileHover={{ x: 6 }}
                style={{ display: 'grid', gridTemplateColumns: '120px 1fr auto', alignItems: 'center', padding: '18px 0', borderBottom: `1px solid ${line(0.2)}`, textDecoration: 'none', color: INK }}>
                <span style={mono(10, { color: INK_2 })}>{c.label}</span>
                <span style={{ fontSize: 17, fontWeight: 600 }}>{c.value}</span>
                <span style={{ color: ACCENT }}>↗</span>
              </motion.a>
            ))}
          </div>
        </div>
        <form onSubmit={e => { e.preventDefault(); try { sendViaEmail(form) } catch { /* mail app not available */ } setSent(true) }}
          style={{ border: `1px solid ${line(0.25)}`, background: PAPER, padding: 28, display: 'flex', flexDirection: 'column', gap: 10, clipPath: CUT(18) }}>
          <p style={mono(9, { color: INK_2 })}><span style={{ background: INK, color: PAPER, padding: '1px 6px', marginRight: 8 }}>Message</span>opens your mail app</p>
          <input required placeholder="Your name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={field} />
          <input required type="email" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={field} />
          <textarea required placeholder="What are you building?" rows={4} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} style={{ ...field, resize: 'none' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}>
            <span style={mono(9, { color: sent ? ACCENT : INK_3 })}>{sent ? 'Opened in your mail app ✓' : 'Replies within a day'}</span>
            <button type="submit" style={{ ...mono(11, { color: PAPER }), background: INK, border: 'none', padding: '12px 20px', cursor: 'pointer' }}>Send →</button>
          </div>
        </form>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 96, paddingTop: 18, borderTop: `1px solid ${line(0.2)}`, ...mono(10, { color: INK_2 }) }}>
        <span>© {new Date().getFullYear()} {PROFILE.name}</span>
        <span>{PROFILE.location}</span>
        <span>End of sheet</span>
      </div>
    </>
  )
}

const BODIES: Record<string, () => React.ReactElement> = {
  about: Hero, work: Work, services: Services, process: Process,
  experience: () => <><SectionTag n="05" label="Experience" /><div style={{ height: 24 }} /><Journey /></>,
  toolkit: Toolkit, contact: Contact,
}

// ── shell ─────────────────────────────────────────────────────────────────────
export default function BlueprintSite() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const refs = useRef<(HTMLElement | null)[]>([])
  const [activeIdx, setActiveIdx] = useState(0)
  const [progress, setProgress] = useState(0)
  const [, setSkin] = useSkin()

  useEffect(() => {
    const root = scrollRef.current
    if (!root) return
    // active section = the last one whose top has passed 40% of the viewport (works for tall pinned sections too)
    const pickSection = () => {
      const line = root.getBoundingClientRect().top + root.clientHeight * 0.4
      let idx = 0
      refs.current.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) idx = i })
      setActiveIdx(idx)
    }
    pickSection()
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        const max = root.scrollHeight - root.clientHeight
        setProgress(max > 0 ? root.scrollTop / max : 0)
        pickSection()
        raf = 0
      })
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => { root.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf) }
  }, [])

  const goTo = (i: number) => refs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div ref={scrollRef} style={{
      position: 'fixed', inset: 0, overflowY: 'auto', overflowX: 'hidden', color: INK, fontFamily: 'var(--font-body)',
      background: PAGE,
      backgroundImage: [
        `linear-gradient(${line(0.09)} 1px, transparent 1px)`,
        `linear-gradient(90deg, ${line(0.09)} 1px, transparent 1px)`,
        `linear-gradient(${line(0.035)} 1px, transparent 1px)`,
        `linear-gradient(90deg, ${line(0.035)} 1px, transparent 1px)`,
      ].join(','),
      backgroundSize: '120px 120px, 120px 120px, 24px 24px, 24px 24px',
      backgroundAttachment: 'local',
    }}>
      {/* top bar */}
      <header style={{ position: 'sticky', top: 0, zIndex: 40, height: 56, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center',
        padding: `0 ${GUTTER}px`, background: `color-mix(in srgb, ${PAGE} 88%, transparent)`, backdropFilter: 'blur(10px)', borderBottom: `1px solid ${line(0.15)}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button type="button" onClick={() => goTo(0)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: DISPLAY, fontWeight: 800, fontSize: 20, letterSpacing: '-0.01em', color: INK }}>KISHAN</button>
          <span style={mono(11, { color: ACCENT })}>&gt; designer<motion.span animate={{ opacity: [1, 0, 1] }} transition={{ duration: 1, repeat: Infinity, times: [0, 0.5, 1] }}>_</motion.span></span>
          <button type="button" onClick={() => setSkin('figma')} title="Back to the canvas view (Figma theme)"
            style={{ ...mono(10, { color: INK }), display: 'flex', alignItems: 'center', gap: 8, border: `1px solid ${line(0.35)}`, background: 'transparent', padding: '5px 9px', cursor: 'pointer', marginLeft: 6 }}>
            <span aria-hidden style={{ width: 10, height: 10, border: `1.5px solid ${ACCENT}`, background: `linear-gradient(90deg, ${ACCENT} 50%, transparent 50%)` }} />← Canvas view
          </button>
        </div>
        <nav style={{ display: 'flex', gap: 26 }}>
          {SECTIONS.map((s, i) => (
            <button key={s.id} type="button" onClick={() => goTo(i)}
              style={{ position: 'relative', background: 'none', border: 'none', padding: '18px 0', cursor: 'pointer', ...mono(11, { color: i === activeIdx ? INK : INK_2, letterSpacing: '0.12em' }) }}>
              <span style={{ color: i === activeIdx ? ACCENT : INK_3, marginRight: 6 }}>0{i + 1}</span>{s.label}
              {i === activeIdx && <motion.span layoutId="bp-nav" style={{ position: 'absolute', left: 0, right: 0, bottom: 12, height: 2, background: ACCENT }} />}
            </button>
          ))}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
          <SkinToggle />
          <ThemeToggle size={28} />
          <a href={asset('/resume/')} target="_blank" rel="noopener noreferrer" style={{ ...mono(11, { color: INK }), textDecoration: 'none', padding: '0 6px' }}>Résumé</a>
          <a href="https://behance.net/kishanspatel" target="_blank" rel="noopener noreferrer"
            style={{ ...mono(11, { color: PAPER }), background: INK, textDecoration: 'none', padding: '9px 14px', clipPath: 'polygon(8px 0, 100% 0, 100% 100%, 0 100%, 0 8px)' }}>+ Behance</a>
        </div>
        <motion.span aria-hidden style={{ position: 'absolute', left: 0, bottom: -1, height: 2, background: ACCENT, width: `${progress * 100}%` }} />
      </header>

      <Rulers progress={progress} sectionIdx={activeIdx} />

      <ScrollRootCtx.Provider value={scrollRef}>
      <main style={{ padding: `0 ${GUTTER}px 40px` }}>
        {SECTIONS.map((s, i) => {
          const Body = BODIES[s.id]
          return (
            <section key={s.id} id={`bp-${s.id}`} data-index={i} ref={el => { refs.current[i] = el }}
              style={{ position: 'relative', scrollMarginTop: 56, padding: i === 0 ? 0 : '120px 0 40px', borderTop: i === 0 ? 'none' : `1px solid ${line(0.15)}` }}>
              {i > 0 && <span aria-hidden style={{ position: 'absolute', top: 14, right: 0, ...mono(9, { color: INK_3 }) }}>Zone {String.fromCharCode(65 + i)}{i + 1}</span>}
              <Body />
            </section>
          )
        })}
      </main>
      </ScrollRootCtx.Provider>
    </div>
  )
}
