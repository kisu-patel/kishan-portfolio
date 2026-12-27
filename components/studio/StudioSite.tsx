'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AI_TOOLS, CONTACT_LINKS, CURRENT_ROLE, PROFILE, PROJECTS, SERVICES, SKILL_DOMAINS, STATS, STEPS, TIMELINE, TOOLS, type WorkScreen } from '@/lib/content'
import { asset, sendViaEmail } from '@/lib/site'
import ThemeSwitch from '@/components/ThemeSwitch'
import { PLAIN_SHOTS, PLAIN_PROJECTS, PLAIN_SERVICES, PLAIN_STEPS, STOPS } from './copy'
import { createMusic, type Music } from './music'
import type { Studio } from './scene'
import './studio.css'

/**
 * "3D desk" theme (skin `studio`): one ordinary scrolling page over a realistic 3D desk.
 * Each section parks the camera at the matching object. The text is plain HTML, so it is readable
 * before the 3D has loaded, and still works if WebGL is missing.
 */
/** Name, position and one-line caption of the picture being shown, with Previous / Next. Used in the card and the big viewer. */
function PictureNote({ screen, shot, count, step }: { screen: WorkScreen; shot: number; count: number; step: (by: number) => void }) {
  return (
    <div className="st-note">
      <div aria-live="polite">
        <p><strong>{screen.label}</strong> <span className="st-meta">{shot + 1} of {count}</span></p>
        <p className="st-meta">{PLAIN_SHOTS[screen.label] ?? screen.caption}</p>
      </div>
      <div className="st-step">
        {([[-1, 'Previous picture', 'M15 5l-7 7 7 7'], [1, 'Next picture', 'M9 5l7 7-7 7']] as const).map(([by, label, d]) => (
          <button key={by} type="button" aria-label={label} title={label} onClick={() => step(by)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
          </button>
        ))}
      </div>
    </div>
  )
}

/** Small preview from public/studio/thumbs (falls back to the full picture); a drawn chart when a project has no pictures. */
function Thumb({ src }: { src?: string }) {
  if (!src) return (
    <svg className="st-thumb" viewBox="0 0 96 60" aria-hidden="true">
      <rect width="96" height="60" fill="#1f3a3d" />
      {[14, 24, 19, 32, 27, 38].map((h, i) => <rect key={i} x={15 + i * 11.5} y={49 - h} width="8" height={h} rx="1.5" fill={i === 5 ? '#f0793a' : '#9fc0bd'} />)}
    </svg>
  )
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="st-thumb" src={asset(src.replace('/work/', '/studio/thumbs/').replace(/\/([^/]+)$/, '-$1'))} alt="" loading="lazy"
      onError={e => { const full = asset(src); if (!e.currentTarget.src.endsWith(full)) e.currentTarget.src = full }} />
  )
}

export default function StudioSite() {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelRef = useRef<HTMLDivElement>(null)
  const studio = useRef<Studio | null>(null)
  const [active, setActive] = useState(0)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [menu, setMenu] = useState(false)
  const [pid, setPid] = useState(PROJECTS[0].id)
  const [shot, setShot] = useState(0)

  const project = PROJECTS.find(p => p.id === pid)!
  const screen = project.screens?.[shot]
  const [story, setStory] = useState(false)
  const viewer = useRef<HTMLDialogElement>(null)
  const step = (by: number) => setShot(n => { const c = project.screens?.length ?? 1; return (n + by + c) % c })

  const music = useRef<Music | null>(null)
  const [playing, setPlaying] = useState(false)
  const [night, setNight] = useState(false)
  const toggleMusic = () => {
    music.current ??= createMusic(setPlaying)
    if (playing) music.current.pause(); else music.current.play()
  }
  useEffect(() => () => { music.current?.dispose(); music.current = null }, [])
  useEffect(() => { if (state === 'ready') studio.current?.setPlaying(playing) }, [state, playing])
  useEffect(() => { if (state === 'ready') studio.current?.setNight(night) }, [state, night])
  const musicLabel = playing ? 'Stop music' : 'Play music', lightLabel = night ? 'Turn off lights' : 'Turn on lights'

  const goTo = useCallback((id: string) => {
    setMenu(false)
    const el = document.getElementById(`desk-${id}`)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
    el?.focus({ preventScroll: true })
  }, [])

  /* Build the 3D scene, and tie it to scrolling, size and pointer */
  useEffect(() => {
    const root = rootRef.current!, canvas = canvasRef.current!
    let gone = false
    const sections = [...root.querySelectorAll<HTMLElement>('[data-stop]')]

    const layout = () => {
      const w = root.clientWidth, h = root.clientHeight
      // The part of the screen the text panel leaves free (matches studio.css)
      const free = w > 900
        ? { x: w * 0.44, y: 72, w: w * 0.54, h: h - 96 }
        : { x: 0, y: 72, w, h: h * 0.42 - 72 }
      studio.current?.resize(w, h, free)
    }
    const onScroll = () => {
      const y = root.scrollTop, vh = root.clientHeight
      // Hold still while a section is being read; move while the next one scrolls in
      let p = 0
      for (let i = 1; i < sections.length; i++) {
        p += Math.max(0, Math.min(1, (y - (sections[i].offsetTop - vh * 0.85)) / (vh * 0.7)))
      }
      studio.current?.setProgress(p)
      setActive(Math.round(p))
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') studio.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointermove', onPointer, { passive: true })
    const ro = new ResizeObserver(() => { layout(); onScroll() })
    ro.observe(root)

    const css = getComputedStyle(root)
    const fonts = { body: css.getPropertyValue('--font-figtree') || 'sans-serif', hand: css.getPropertyValue('--font-kalam') || 'cursive' }
    import('./scene')
      .then(m => m.createStudio(canvas, fonts, window.matchMedia('(pointer: coarse)').matches))
      .then(s => {
        if (gone) { s.dispose(); return }
        studio.current = s
        s.onFrame((pts, p) => {
          const box = labelRef.current
          if (!box) return
          box.style.opacity = String(Math.max(0, 1 - p * 4))
          box.style.visibility = p > 0.25 ? 'hidden' : 'visible'
          for (const el of box.children as HTMLCollectionOf<HTMLElement>) {
            const q = pts[el.dataset.id!]
            el.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -100%)`
          }
        })
        layout(); onScroll()
        setState('ready')
      })
      .catch(err => { if (!gone) { console.warn('3D desk unavailable, showing the picture instead.', err); setState('failed') } })

    return () => {
      gone = true
      root.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onPointer)
      ro.disconnect()
      studio.current?.dispose()
      studio.current = null
    }
  }, [])

  /* The monitor shows a welcome screen, and the open project once the visitor is in My work */
  const inWork = STOPS[active].id === 'work'
  useEffect(() => {
    if (state !== 'ready') return
    if (inWork) studio.current?.setScreen(screen ? { src: asset(screen.light) } : null, project.title)
    else studio.current?.setScreen(null)
  }, [state, inWork, screen, project.title])

  useEffect(() => {
    if (!menu) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [menu])

  /* The coloured pill in the menu slides to the section being read */
  const nav = useRef<HTMLElement>(null)
  const [here, setHere] = useState<{ x: number; w: number } | null>(null)
  useEffect(() => {
    const el = nav.current!
    const place = () => { const b = el.querySelector<HTMLElement>('[aria-current]'); setHere(b ? { x: b.offsetLeft, w: b.offsetWidth } : null) }
    place()
    const ro = new ResizeObserver(place); ro.observe(el)
    return () => ro.disconnect()
  }, [active])
  const [first, ...rest] = PROFILE.name.split(' ')

  const section = (id: string) => ({ id: `desk-${id}`, 'data-stop': id, tabIndex: -1 })

  return (
    <div className={`st ${state}`} style={{ '--poster': `url(${asset('/studio/poster.jpg')})` } as React.CSSProperties}>
      <canvas ref={canvasRef} className="st-canvas" aria-hidden="true" />

      <header className="st-bar">
        <button type="button" className="st-name" onClick={() => goTo('home')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset('/studio/kishan-face.jpg')} alt="" width={44} height={44} />
          <span><b>{first}<i> {rest.join(' ')}</i></b><small>{CURRENT_ROLE.title}</small></span>
        </button>
        <nav ref={nav} className={menu ? 'open' : ''} id="st-menu" aria-label="Main">
          <span className="st-here" style={here ? { width: here.w, transform: `translateX(${here.x}px)` } : { opacity: 0 }} aria-hidden="true" />
          {STOPS.slice(1).map((s, i) => (
            <button key={s.id} type="button" aria-current={active === i + 1 ? 'true' : undefined} onClick={() => goTo(s.id)}>{s.label}</button>
          ))}
        </nav>
        <div className="st-bar-end">
          <ThemeSwitch className="st-switch" />
          <button type="button" className="st-menu" aria-expanded={menu} aria-controls="st-menu" onClick={() => setMenu(m => !m)}>{menu ? 'Close' : 'Menu'}</button>
        </div>
      </header>

      <div ref={rootRef} className="st-scroll">
        <section {...section('home')} className="st-home">
          <div className="st-panel">
            <h1>Hi, I’m Kishan. I make complicated software easy to use.</h1>
            <p>Welcome to my desk. Play some music, then scroll down and I’ll show you around.</p>
            <div className="st-actions">
              <button type="button" className="st-btn" onClick={() => goTo('work')}>See my work</button>
              <button type="button" className="st-btn plain" onClick={() => goTo('contact')}>Contact me</button>
            </div>
          </div>
          {/* Labels pinned to the objects on the desk (desktop only) */}
          <div ref={labelRef} className="st-labels">
            {STOPS.slice(1).map(s => <button key={s.id} data-id={s.id} type="button" onClick={() => goTo(s.id)} onPointerEnter={() => studio.current?.hop(s.id)} onFocus={() => studio.current?.hop(s.id)}>{s.label}</button>)}
            <button data-id="music" type="button" className="act" onClick={toggleMusic}>{musicLabel}</button>
            <button data-id="lights" type="button" className="act" onClick={() => setNight(!night)}>{lightLabel}</button>
          </div>
        </section>

        <section {...section('about')}>
          <div className="st-panel">
            <h2>About me</h2>
            <p>I’m a UX designer at {PROFILE.company} in Ahmedabad, India. I work on {PROFILE.product}, software that companies use to keep their computers and networks running.</p>
            <p>My job is to decide how each screen looks and works, so people can spot a problem and fix it without a manual.</p>
            <dl className="st-stats">
              <div><dt>years at {PROFILE.company}</dt><dd>{STATS[0].val}{STATS[0].suffix}</dd></div>
              <div><dt>product areas designed</dt><dd>{STATS[1].val}{STATS[1].suffix}</dd></div>
            </dl>
            <a className="st-btn plain" href={asset('/resume/')} target="_blank" rel="noopener noreferrer">Open my resume</a>
          </div>
        </section>

        <section {...section('work')}>
          <div className="st-panel">
            <h2>My work</h2>
            <p>Choose a project and it appears on the screen.</p>
            <ul className="st-projects">
              {PROJECTS.map(p => {
                const open = p.id === pid
                return (
                  <li key={p.id} className={open ? 'open' : ''}>
                    <button type="button" className="st-project" aria-expanded={open} onClick={() => { if (!open) { setPid(p.id); setShot(0); setStory(false) } }}>
                      {!open && <Thumb src={p.screens?.[0].light} />}
                      <span className="st-project-text">
                        <span className="st-project-name">{PLAIN_PROJECTS[p.id]?.name ?? p.title}</span>
                        <span className="st-meta">{p.title}, {p.year}</span>
                      </span>
                      <span className="st-project-end" aria-hidden="true">{open ? 'On screen' : 'Show'}</span>
                    </button>
                    {open && (
                      <div className="st-project-body">
                        <p>{PLAIN_PROJECTS[p.id]?.line ?? p.subtitle}</p>
                        {p.screens && screen && (
                          <div className="st-pictures">
                            {/* Phones only: the 3D monitor may be scrolled out of view there */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img className="st-inline" src={asset(screen.light)} alt={PLAIN_SHOTS[screen.label] ?? screen.caption} loading="lazy" />
                            <div className="st-shots" role="group" aria-label="Pictures of this project">
                              {p.screens.map((s, i) => <button key={s.label} type="button" aria-pressed={i === shot} aria-label={s.label} title={s.label} onClick={() => setShot(i)}><Thumb src={s.light} /></button>)}
                            </div>
                            <PictureNote screen={screen} shot={shot} count={p.screens.length} step={step} />
                          </div>
                        )}
                        <div className="st-visit">
                          {p.link && <a className="st-btn" href={p.link.href} target="_blank" rel="noopener noreferrer">Open the live project</a>}
                          {p.repo && <a className="st-btn plain" href={p.repo} target="_blank" rel="noopener noreferrer">See the code on GitHub</a>}
                          {screen && <button type="button" className="st-btn plain" onClick={() => viewer.current?.showModal()}>See it bigger</button>}
                          <button type="button" className={`st-btn${p.link ? ' plain' : ''}`} aria-expanded={story} aria-controls="st-story" onClick={() => setStory(!story)}>{story ? 'Hide the story' : 'Read the full story'}</button>
                        </div>
                        <div id="st-story" className="st-story" hidden={!story}>
                          {p.problem && <><h3>The problem</h3><p>{p.problem}</p></>}
                          {p.solution && <><h3>What I made</h3><p>{p.solution}</p></>}
                          <h3>What I did</h3><ul>{p.contributions.map(c => <li key={c}>{c}</li>)}</ul>
                          <h3>The result</h3><p>{p.outcome}</p>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        <section {...section('services')}>
          <div className="st-panel">
            <h2>How I can help</h2>
            <ul className="st-list">
              {PLAIN_SERVICES.map((s, i) => <li key={s.name}><h3>{s.name}</h3><p>{s.line}</p><p className="st-meta">Designers call this {SERVICES[i].title}.</p></li>)}
            </ul>
          </div>
        </section>

        <section {...section('process')}>
          <div className="st-panel">
            <h2>How I work</h2>
            <p>Five steps, the same every time.</p>
            <ol className="st-steps">
              {PLAIN_STEPS.map((s, i) => <li key={s.name}><b>{i + 1}</b><div><h3>{s.name}</h3><p>{s.line}</p></div></li>)}
            </ol>
            <details>
              <summary>See each step in detail</summary>
              {STEPS.map(s => <div key={s.label}><h3>{s.label}</h3><p>{s.description}</p></div>)}
            </details>
          </div>
        </section>

        <section {...section('experience')}>
          <div className="st-panel">
            <h2>Experience</h2>
            <p>Each book is one part of my career.</p>
            <ul className="st-list">
              {TIMELINE.map(t => (
                <li key={t.role}>
                  <h3>{t.role}</h3>
                  <p>{t.company}</p>
                  <p className="st-meta">{t.period.replace('—', 'to')}</p>
                  {t.previous && <p className="st-meta">Before that: {t.previous.title}, {t.previous.period.replace('—', 'to')}</p>}
                  <details><summary>What I did</summary><ul>{t.bullets.map(b => <li key={b}>{b}</li>)}</ul></details>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section {...section('toolkit')}>
          <div className="st-panel">
            <h2>Tools</h2>
            <h3>For designing</h3>
            <p>{TOOLS.join(', ')}</p>
            <h3>AI helpers</h3>
            <p>{AI_TOOLS.map(t => t.name).join(', ')}</p>
            <details>
              <summary>See all my skills</summary>
              {SKILL_DOMAINS.map(d => <div key={d.area}><h3>{d.area}</h3><p>{d.skills.join(', ')}</p></div>)}
            </details>
          </div>
        </section>

        <section {...section('contact')}>
          <div className="st-panel"><Contact /></div>
        </section>
      </div>

      {/* Music and lights, within reach on every section */}
      <div className="st-dock">
        {active > 0 && (
          <button type="button" onClick={() => goTo(STOPS[0].id)} aria-label="Back to full view" title="Back to full view">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6" /></svg>
            <span>Back to full view</span>
          </button>
        )}
        <button type="button" onClick={toggleMusic} aria-label={musicLabel} title={musicLabel}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{playing ? <path d="M8 5v14M16 5v14" strokeWidth="4" /> : <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>}</svg>
          <span>{musicLabel}</span>
        </button>
        {/* Contact is already an evening scene with the lamp on */}
        {state === 'ready' && active < STOPS.length - 1 && (
          <button type="button" onClick={() => setNight(!night)} aria-label={lightLabel} title={lightLabel}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill={night ? '#ffc861' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 17a7 7 0 1 1 6 0v2H9zM10 22h4" /></svg>
            <span>{lightLabel}</span>
          </button>
        )}
      </div>

      {/* Big picture viewer: Esc, the Close button or a click outside closes it; arrow keys change the picture */}
      <dialog ref={viewer} className="st-viewer" aria-label={`${project.title} pictures`}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}
        onKeyDown={e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}>
        {screen && project.screens && (
          <div className="st-viewer-in">
            <button type="button" className="st-btn plain st-close" autoFocus onClick={() => viewer.current?.close()}>Close</button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="st-big"><img key={screen.light} className={screen.fit === 'contain' ? 'tall' : ''} src={asset(screen.light)} alt={PLAIN_SHOTS[screen.label] ?? screen.caption} /></div>
            <PictureNote screen={screen} shot={shot} count={project.screens.length} step={step} />
          </div>
        )}
      </dialog>
    </div>
  )
}

function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  return (
    <>
      <h2>Let’s talk</h2>
      <p>Have an idea, or a product people find hard to use? Tell me about it.</p>
      <form onSubmit={e => { e.preventDefault(); sendViaEmail(form) }}>
        <label>Your name<input required autoComplete="name" value={form.name} onChange={set('name')} /></label>
        <label>Your email<input required type="email" autoComplete="email" value={form.email} onChange={set('email')} /></label>
        <label>Your message<textarea required rows={3} value={form.message} onChange={set('message')} /></label>
        <button type="submit" className="st-btn">Write the email</button>
        <p className="st-meta">Your mail app opens with the message ready to send.</p>
      </form>
      <ul className="st-contacts">
        {CONTACT_LINKS.map(l => <li key={l.label}><a className="st-link" href={l.href} target="_blank" rel="noopener noreferrer">{l.label}: {l.value}</a></li>)}
      </ul>
    </>
  )
}
