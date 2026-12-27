'use client'

import { useState } from 'react'
import {
  AI_TOOLS, CONTACT_BLURB, CONTACT_LINKS, METHODS, PROCESS_LABELS, PROFILE, PROJECTS, SERVICES,
  SKILL_DOMAINS, SPECS, STATS, STEPS, TIMELINE, TOOLS,
} from '@/lib/content'
import { asset, sendViaEmail } from '@/lib/site'

/** The real portfolio content for each district. Everything comes from lib/content.ts. */
export default function SectionContent({ id }: { id: string }) {
  switch (id) {
    case 'about': return <About />
    case 'work': return <Work />
    case 'services': return <Services />
    case 'process': return <Process />
    case 'experience': return <Experience />
    case 'toolkit': return <Toolkit />
    default: return <Contact />
  }
}

const Chips = ({ items }: { items: string[] }) => <ul className="pc-chips">{items.map(t => <li key={t}>{t}</li>)}</ul>

function About() {
  return (
    <>
      <div className="pc-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset('/play/kishan.jpg')} alt={`Portrait of ${PROFILE.name}`} width={560} height={560} />
        <div>
          <h3>{PROFILE.name}</h3>
          <p className="pc-role">{PROFILE.role} at {PROFILE.company}</p>
          <p>{PROFILE.location}</p>
        </div>
      </div>
      <p className="pc-lead">{PROFILE.bio}</p>
      <dl className="pc-stats">
        {STATS.map(s => <div key={s.label}><dt>{s.label}</dt><dd>{s.val}{s.suffix}{s.unit === 'yrs' && <small> yrs</small>}</dd></div>)}
      </dl>
      <section><h4>Focus</h4><Chips items={SPECS} /></section>
      <a className="pg-btn" href={asset('/resume/')} target="_blank" rel="noopener noreferrer">Open resume</a>
    </>
  )
}

function Work() {
  const [pid, setPid] = useState(PROJECTS[0].id)
  const [shot, setShot] = useState(0)
  const p = PROJECTS.find(x => x.id === pid)!
  const screen = p.screens?.[shot]
  return (
    <>
      <div className="pc-tabs" role="group" aria-label="Projects">
        {PROJECTS.map(x => (
          <button key={x.id} type="button" aria-pressed={x.id === pid} onClick={() => { setPid(x.id); setShot(0) }}>{x.title}</button>
        ))}
      </div>
      <div className="pc-title">
        <h3>{p.subtitle}</h3>
        <p>{p.type}, {p.year}. {p.scope}</p>
      </div>
      {screen && (
        <figure className="pc-shot">
          <a href={asset(screen.light)} target="_blank" rel="noopener noreferrer" aria-label={`Open ${screen.label} full size`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={screen.light} src={asset(screen.light)} alt={screen.caption} style={{ aspectRatio: screen.ratio ?? '1411 / 802', objectFit: screen.fit ?? 'cover' }} />
          </a>
          <figcaption>{screen.caption}</figcaption>
          <div className="pc-thumbs" role="group" aria-label="Screens">
            {p.screens!.map((s, i) => <button key={s.label} type="button" aria-pressed={i === shot} onClick={() => setShot(i)}>{s.label}</button>)}
          </div>
        </figure>
      )}
      {p.problem && <section><h4>Problem</h4><p>{p.problem}</p></section>}
      {p.solution && <section><h4>Solution</h4><p>{p.solution}</p></section>}
      <section><h4>What I did</h4><ul className="pc-list">{p.contributions.map(c => <li key={c}>{c}</li>)}</ul></section>
      <section className="pc-outcome"><h4>Outcome</h4><p>{p.outcome}</p></section>
      <section>
        <h4>Stages covered</h4>
        <Chips items={PROCESS_LABELS.filter((_, i) => p.process[i])} />
      </section>
      {p.link && <a className="pg-btn" href={p.link.href} target="_blank" rel="noopener noreferrer">{p.link.label}</a>}
    </>
  )
}

function Services() {
  return <>{SERVICES.map(s => (
    <article key={s.title} className="pc-card">
      <h3>{s.title}</h3><p>{s.description}</p><Chips items={s.deliverables} />
    </article>
  ))}</>
}

function Process() {
  return (
    <ol className="pc-steps">
      {STEPS.map((s, i) => (
        <li key={s.label}><b>{i + 1}</b><div><h3>{s.label}</h3><p>{s.description}</p><p className="pc-out">Output: {s.output}</p></div></li>
      ))}
    </ol>
  )
}

function Experience() {
  return <>{TIMELINE.map(t => (
    <article key={t.role} className={`pc-card${t.accent ? ' hot' : ''}`}>
      <div className="pc-title"><h3>{t.role}</h3><p>{t.company}<br />{t.period}</p></div>
      <ul className="pc-list">{t.bullets.map(b => <li key={b}>{b}</li>)}</ul>
    </article>
  ))}</>
}

function Toolkit() {
  return (
    <>
      <section><h4>Design tools</h4><Chips items={TOOLS} /></section>
      <section><h4>AI tools</h4><Chips items={AI_TOOLS.map(t => t.name)} /></section>
      <section><h4>Methods</h4><Chips items={METHODS} /></section>
      {SKILL_DOMAINS.map(d => (
        <article key={d.area} className="pc-card"><div className="pc-title"><h3>{d.area}</h3><p>{d.note}</p></div><Chips items={d.skills} /></article>
      ))}
    </>
  )
}

function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  return (
    <>
      <p className="pc-lead">{CONTACT_BLURB}</p>
      <ul className="pc-links">
        {CONTACT_LINKS.map(l => (
          <li key={l.label}><a href={l.href} target="_blank" rel="noopener noreferrer"><b>{l.label}</b><span>{l.value}</span></a></li>
        ))}
      </ul>
      <form className="pc-form" onSubmit={e => { e.preventDefault(); sendViaEmail(form) }}>
        <label>Name<input required autoComplete="name" value={form.name} onChange={set('name')} /></label>
        <label>Email<input required type="email" autoComplete="email" value={form.email} onChange={set('email')} /></label>
        <label>Message<textarea required rows={4} value={form.message} onChange={set('message')} /></label>
        <button className="pg-btn" type="submit">Write the email</button>
        <p className="pc-note">This opens your mail app with the message filled in.</p>
      </form>
    </>
  )
}
