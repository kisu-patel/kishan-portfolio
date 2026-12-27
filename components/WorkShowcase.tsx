'use client'

/**
 * The Work showcase — project list on the left, the selected project's detail on the
 * right (process bars, problem → solution, light/dark screenshot viewer, contributions,
 * outcome, tags). Rendered by BOTH the presentation Work slide and the canvas WorkFrame,
 * so the two can never drift. Content: PROJECTS in lib/content.ts.
 */

import { useEffect, useState, type CSSProperties } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PROJECTS, PROCESS_LABELS, type Project } from '@/lib/content'
import { useTheme } from '@/hooks/useTheme'
import { asset } from '@/lib/site'

function ProjectMockup({ id }: { id: string }) {
  const base: CSSProperties = {
    width: '100%', height: '100%',
    background: 'var(--c-111111)', borderRadius: 6, overflow: 'hidden',
    border: '1px solid rgba(var(--rgb-ffffff), calc(0.06 * var(--ink-a)))',
    position: 'relative', flexShrink: 0,
  }
  const bar = (color: string, w: string, delay = 0): CSSProperties => ({
    height: 4, borderRadius: 2, background: color, width: w,
    marginBottom: 3, opacity: 0.7,
  })

  if (id === 'rum') return (
    <div style={base}>
      {/* Top bar */}
      <div style={{ padding: '8px 8px 4px', borderBottom: '1px solid rgba(var(--rgb-ffffff), calc(0.05 * var(--ink-a)))', display: 'flex', gap: 4, alignItems: 'center' }}>
        {['var(--c-3a3a3a)','var(--c-3a3a3a)','var(--c-c8a96e)'].map((c,i)=><div key={i} style={{width:6,height:6,borderRadius:'50%',background:c}}/>)}
        <div style={{ flex:1, height:4, borderRadius:2, background:'var(--c-1e1e1e)', marginLeft:4 }}/>
      </div>
      {/* Metric cards row */}
      <div style={{ display:'flex', gap:4, padding:'6px 6px 0' }}>
        {[['var(--c-7eb8e8)','72%'],['var(--c-7ee8a8)','88%'],['var(--c-e8c87e)','64%']].map(([c,w],i)=>(
          <div key={i} style={{ flex:1, background:'var(--c-181818)', borderRadius:3, padding:4, border:'1px solid rgba(var(--rgb-ffffff), calc(0.04 * var(--ink-a)))' }}>
            <div style={{ height:3, borderRadius:1, background:c as string, width:w, opacity:0.55, marginBottom:3 }}/>
            <div style={{ height:2, borderRadius:1, background:'var(--c-2a2a2a)', width:'60%' }}/>
          </div>
        ))}
      </div>
      {/* Chart area */}
      <div style={{ margin:'5px 6px 4px', height:36, background:'var(--c-141414)', borderRadius:3, border:'1px solid rgba(var(--rgb-ffffff), calc(0.03 * var(--ink-a)))', position:'relative', overflow:'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 160 36" preserveAspectRatio="none">
          <polyline points="0,28 20,22 40,18 60,24 80,14 100,18 120,10 140,14 160,8"
            fill="none" stroke="rgba(var(--rgb-7eb8e8), 0.5)" strokeWidth="1.5"/>
          <polygon points="0,28 20,22 40,18 60,24 80,14 100,18 120,10 140,14 160,8 160,36 0,36"
            fill="url(#rumgrd)"/>
          <defs><linearGradient id="rumgrd" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(var(--rgb-7eb8e8), 0.15)"/>
            <stop offset="100%" stopColor="rgba(var(--rgb-7eb8e8), 0)"/>
          </linearGradient></defs>
        </svg>
      </div>
      {/* Session rows */}
      {[0,1,2].map(i=>(
        <div key={i} style={{ display:'flex', gap:5, alignItems:'center', padding:'2px 6px' }}>
          <div style={{ width:3, height:3, borderRadius:'50%', background: i===0?'var(--c-7eb8e8)':'var(--c-2a2a2a)', flexShrink:0 }}/>
          <div style={{ height:3, borderRadius:1, background:'var(--c-1e1e1e)', width:`${55+i*15}%` }}/>
          <div style={{ marginLeft:'auto', height:3, borderRadius:1, background:'var(--c-1e1e1e)', width:18, flexShrink:0 }}/>
        </div>
      ))}
    </div>
  )

  if (id === 'dashboard') return (
    <div style={base}>
      <div style={{ padding:'8px 8px 4px', borderBottom:'1px solid rgba(var(--rgb-ffffff), calc(0.05 * var(--ink-a)))', display:'flex', gap:4, alignItems:'center' }}>
        {['var(--c-3a3a3a)','var(--c-3a3a3a)','var(--c-c8a96e)'].map((c,i)=><div key={i} style={{width:6,height:6,borderRadius:'50%',background:c}}/>)}
        <div style={{flex:1,height:4,borderRadius:2,background:'var(--c-1e1e1e)',marginLeft:4}}/>
      </div>
      <div style={{ display:'flex', gap:5, padding:6, height:'calc(100% - 22px)' }}>
        {/* widget grid */}
        <div style={{ flex:1, display:'grid', gridTemplateColumns:'1fr 1fr', gridAutoRows:'1fr', gap:4 }}>
          <div style={{ gridColumn:'1 / 3', borderRadius:3, background:'rgba(var(--rgb-b87ee8), 0.12)', border:'1px solid rgba(var(--rgb-b87ee8), 0.25)', padding:4 }}>
            <div style={bar('var(--c-b87ee8)','45%')}/><div style={bar('var(--c-e85a5a)','70%')}/><div style={bar('var(--c-c8a96e)','55%')}/>
          </div>
          {[0,1].map(i=>(
            <div key={i} style={{ borderRadius:3, background:'var(--c-161616)', padding:4, display:'flex', alignItems:'flex-end', gap:2 }}>
              {[40,65,35,80,55,70].map((h,j)=><div key={j} style={{ flex:1, height:`${h}%`, borderRadius:1, background: i ? 'var(--c-7eb8e8)' : 'var(--c-7ee8a8)', opacity:0.6 }}/>)}
            </div>
          ))}
        </div>
        {/* AI chat panel */}
        <div style={{ width:'34%', borderRadius:3, background:'var(--c-161616)', border:'1px solid rgba(var(--rgb-ffffff), calc(0.06 * var(--ink-a)))', padding:4, display:'flex', flexDirection:'column', gap:3 }}>
          <div style={{ alignSelf:'flex-end', width:'70%', height:5, borderRadius:3, background:'rgba(var(--rgb-ffffff), calc(0.12 * var(--ink-a)))' }}/>
          <div style={{ flex:1, borderRadius:2, border:'1px solid rgba(var(--rgb-b87ee8), 0.3)' }}/>
          <div style={{ height:6, borderRadius:3, background:'var(--c-c8a96e)', width:'50%', alignSelf:'flex-end', opacity:0.8 }}/>
        </div>
      </div>
    </div>
  )

  if (id === 'metric') return (
    <div style={base}>
      <div style={{ padding:'8px 8px 4px', borderBottom:'1px solid rgba(var(--rgb-ffffff), calc(0.05 * var(--ink-a)))', display:'flex', gap:4, alignItems:'center' }}>
        {['var(--c-3a3a3a)','var(--c-3a3a3a)','var(--c-c8a96e)'].map((c,i)=><div key={i} style={{width:6,height:6,borderRadius:'50%',background:c}}/>)}
        <div style={{flex:1,height:4,borderRadius:2,background:'var(--c-1e1e1e)',marginLeft:4}}/>
      </div>
      {/* Query bar */}
      <div style={{ display:'flex', gap:4, padding:'6px 6px 4px' }}>
        <div style={{ flex:2, height:16, borderRadius:3, background:'var(--c-181818)', border:'1px solid rgba(var(--rgb-7ec89e), 0.2)', display:'flex', alignItems:'center', padding:'0 5px', gap:3 }}>
          <div style={{ width:24, height:3, borderRadius:1, background:'rgba(var(--rgb-7ec89e), 0.35)' }}/>
          <div style={{ width:14, height:3, borderRadius:1, background:'var(--c-282828)' }}/>
        </div>
        <div style={{ flex:1, height:16, borderRadius:3, background:'var(--c-181818)', border:'1px solid rgba(var(--rgb-ffffff), calc(0.04 * var(--ink-a)))' }}/>
        <div style={{ width:24, height:16, borderRadius:3, background:'rgba(var(--rgb-7ec89e), 0.12)', border:'1px solid rgba(var(--rgb-7ec89e), 0.2)', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ width:8, height:3, borderRadius:1, background:'rgba(var(--rgb-7ec89e), 0.5)' }}/>
        </div>
      </div>
      {/* Dual chart area */}
      <div style={{ margin:'0 6px 4px', height:44, background:'var(--c-141414)', borderRadius:3, border:'1px solid rgba(var(--rgb-ffffff), calc(0.03 * var(--ink-a)))', position:'relative', overflow:'hidden' }}>
        <svg width="100%" height="100%" viewBox="0 0 160 44" preserveAspectRatio="none">
          <polyline points="0,34 28,24 56,30 84,16 112,22 140,12 160,18" fill="none" stroke="rgba(var(--rgb-7ec89e), 0.55)" strokeWidth="1.5"/>
          <polyline points="0,38 28,32 56,36 84,28 112,34 140,24 160,30" fill="none" stroke="rgba(var(--rgb-c8a96e), 0.4)" strokeWidth="1" strokeDasharray="3,2"/>
          {/* Y axis ticks */}
          {[8,22,36].map(y=><line key={y} x1="0" y1={y} x2="160" y2={y} stroke="rgba(var(--rgb-ffffff), calc(0.03 * var(--ink-a)))" strokeWidth="0.5"/>)}
        </svg>
      </div>
      {/* Legend */}
      <div style={{ display:'flex', gap:8, padding:'0 6px' }}>
        {[['rgba(var(--rgb-7ec89e), 0.55)','Metric A'],['rgba(var(--rgb-c8a96e), 0.5)','Metric B']].map(([c,l])=>(
          <div key={l as string} style={{ display:'flex', alignItems:'center', gap:3 }}>
            <div style={{ width:10, height:2, background:c as string, borderRadius:1 }}/>
            <span style={{ fontSize:8, color:'var(--t-333333)' }}>{l}</span>
          </div>
        ))}
      </div>
    </div>
  )

  if (id === 'medsurg') return (
    <div style={base}>
      <img src={asset('/work/medsurg/admin-dashboard.jpg')} alt="" aria-hidden
        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top left', display: 'block' }} />
    </div>
  )

  // default ('elements') — design system preview
  return (
    <div style={base}>
      <div style={{ padding:'8px 8px 4px', borderBottom:'1px solid rgba(var(--rgb-ffffff), calc(0.05 * var(--ink-a)))', display:'flex', gap:4, alignItems:'center' }}>
        {['var(--c-3a3a3a)','var(--c-3a3a3a)','var(--c-c8a96e)'].map((c,i)=><div key={i} style={{width:6,height:6,borderRadius:'50%',background:c}}/>)}
        <div style={{flex:1,height:4,borderRadius:2,background:'var(--c-1e1e1e)',marginLeft:4}}/>
      </div>
      <div style={{ padding:'5px 6px', display:'flex', flexDirection:'column', gap:6 }}>
        {/* Color tokens */}
        <div>
          <div style={{ fontSize:7, color:'var(--t-333333)', letterSpacing:'0.1em', marginBottom:3 }}>COLOR TOKENS</div>
          <div style={{ display:'flex', gap:3 }}>
            {['var(--c-c8a96e)','var(--c-7eb8e8)','var(--c-7ee8a8)','var(--c-e87eb8)','var(--c-b87ee8)','var(--c-e8c87e)'].map(c=>(
              <div key={c} style={{ width:14, height:14, borderRadius:2, background:c, opacity:0.75 }}/>
            ))}
          </div>
        </div>
        {/* Typography scale */}
        <div>
          <div style={{ fontSize:7, color:'var(--t-333333)', letterSpacing:'0.1em', marginBottom:3 }}>TYPE SCALE</div>
          {[['H1','var(--c-e8e2d8)','70%'],['Body','var(--c-686460)','55%'],['Label','var(--c-3a3a3a)','45%']].map(([l,c,w])=>(
            <div key={l as string} style={{ display:'flex', gap:5, alignItems:'center', marginBottom:2 }}>
              <span style={{ fontSize:7, color:'var(--t-2a2a2a)', width:18, flexShrink:0 }}>{l}</span>
              <div style={{ height: l==='H1'?4:l==='Body'?3:2, borderRadius:1, background:c as string, width:w, opacity:0.6 }}/>
            </div>
          ))}
        </div>
        {/* Component samples */}
        <div style={{ display:'flex', gap:4 }}>
          <div style={{ height:12, borderRadius:2, background:'rgba(var(--rgb-b87ee8), 0.25)', border:'1px solid rgba(var(--rgb-b87ee8), 0.3)', padding:'0 6px', display:'flex', alignItems:'center' }}>
            <div style={{ width:18, height:2, borderRadius:1, background:'rgba(var(--rgb-b87ee8), 0.6)' }}/>
          </div>
          <div style={{ height:12, borderRadius:2, background:'var(--c-1a1a1a)', border:'1px solid rgba(var(--rgb-ffffff), calc(0.07 * var(--ink-a)))', padding:'0 4px', display:'flex', alignItems:'center', gap:3 }}>
            <div style={{ width:4, height:4, borderRadius:'50%', border:'1px solid rgba(var(--rgb-ffffff), calc(0.2 * var(--ink-a)))' }}/>
            <div style={{ width:14, height:2, borderRadius:1, background:'var(--c-2a2a2a)' }}/>
          </div>
        </div>
      </div>
    </div>
  )
}

/** A product screen captured in both themes (paths under /public). */

/** Problem → Solution + clickable product-screen viewer (used when a project has `problem`). */
function CaseStudyBlock({ proj }: { proj: Project }) {
  const [shot, setShot] = useState(0)
  const [siteTheme] = useTheme()
  const [mode, setMode] = useState<'dark' | 'light'>(siteTheme)
  // Screenshots follow the site theme by default; the local toggle can still flip them.
  useEffect(() => { setMode(siteTheme) }, [siteTheme])
  const screens = proj.screens ?? []
  const cur = screens[shot]
  const label: CSSProperties = { fontSize: 10, color: 'var(--c-c8a96e)', letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }
  const body: CSSProperties = { fontSize: 'clamp(12px, 0.95vw, 14px)', color: 'var(--c-7a766f)', lineHeight: 1.7 }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.45fr)', gap: 'clamp(18px, 2.4vw, 36px)', marginBottom: 24 }}>
      {/* Problem / Solution */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}
          style={{ paddingLeft: 14, borderLeft: '2px solid rgba(var(--rgb-e85a5a), 0.45)' }}>
          <p style={label}>The Problem</p>
          <p style={body}>{proj.problem}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}
          style={{ paddingLeft: 14, borderLeft: '2px solid rgba(var(--rgb-c8a96e), 0.6)' }}>
          <p style={label}>The Solution</p>
          <p style={body}>{proj.solution}</p>
        </motion.div>
      </div>

      {/* Screen viewer */}
      {cur && (
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {screens.map((sc, i) => (
              <button key={sc.label} onClick={() => setShot(i)} aria-pressed={i === shot}
                style={{ fontSize: 11, letterSpacing: '0.04em', padding: '4px 10px', borderRadius: 3, cursor: 'pointer', fontFamily: 'inherit',
                  color: i === shot ? 'var(--c-c8a96e)' : 'var(--c-585450)',
                  background: i === shot ? 'rgba(var(--rgb-c8a96e), 0.08)' : 'transparent',
                  border: `1px solid ${i === shot ? 'rgba(var(--rgb-c8a96e), 0.4)' : 'rgba(var(--rgb-ffffff), calc(0.07 * var(--ink-a)))'}`,
                  transition: 'color 0.2s, background 0.2s, border-color 0.2s' }}>
                {sc.label}
              </button>
            ))}
          </div>
          {/* Theme toggle — every screen ships in dark + light */}
          <div role="group" aria-label="Screenshot theme"
            style={{ display: 'flex', flexShrink: 0, padding: 2, borderRadius: 4, border: '1px solid rgba(var(--rgb-ffffff), calc(0.07 * var(--ink-a)))' }}>
            {(['dark', 'light'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m}
                style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 9px', borderRadius: 3, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                  color: mode === m ? 'var(--t-0d0d0d)' : 'var(--c-585450)', background: mode === m ? 'var(--c-c8a96e)' : 'transparent', transition: 'color 0.2s, background 0.2s' }}>
                {m === 'dark' ? '◐ Dark' : '○ Light'}
              </button>
            ))}
          </div>
          </div>
          <a href={asset(cur[mode])} target="_blank" rel="noopener noreferrer"
            style={{ display: 'block', position: 'relative', aspectRatio: cur.ratio ?? '1411 / 802', borderRadius: 6, overflow: 'hidden', border: '1px solid rgba(var(--rgb-ffffff), calc(0.08 * var(--ink-a)))', background: mode === 'light' ? '#ffffff' : '#0b1120', transition: 'background 0.25s', boxShadow: '0 20px 50px rgba(0,0,0,0.45)' }}>
            <AnimatePresence mode="wait">
              <motion.img key={cur[mode]} src={asset(cur[mode])} alt={`${proj.title} — ${cur.label} (${mode} theme)`}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'top center' }} />
            </AnimatePresence>
          </a>
          <p style={{ fontSize: 12, color: 'var(--c-686460)', lineHeight: 1.5, minHeight: 36 }}>
            <span style={{ color: 'var(--c-d8d2c8)', fontWeight: 600, marginRight: 6 }}>{cur.label}</span>{cur.caption}
          </p>
        </motion.div>
      )}
    </div>
  )
}

const PROJECT_MS = 10_000

export default function WorkShowcase() {
  const [active, setActive] = useState(0)
  const proj = PROJECTS[active]
  // Auto-advance to the next project every 10s; restarted whenever a project is picked by hand.
  const [cycle, setCycle] = useState(0)
  const [reduced, setReduced] = useState(false)
  useEffect(() => { setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches) }, [])
  useEffect(() => {
    if (reduced || PROJECTS.length < 2) return
    const t = setTimeout(() => setActive(a => (a + 1) % PROJECTS.length), PROJECT_MS)
    return () => clearTimeout(t)
  }, [active, cycle, reduced])

  return (
    <div style={{ flex: 1, display: 'flex', gap: 'clamp(24px, 3vw, 48px)', minHeight: 0, position: 'relative', zIndex: 2 }}>
      {/* Left: project selector */}
      <div style={{ width: 'clamp(180px, 20vw, 240px)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
        {PROJECTS.map((p, i) => (
          <motion.button
            key={p.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.2 + i * 0.1 }}
            onClick={() => { setActive(i); setCycle(c => c + 1) }}
            whileHover={{ x: 3 }}
            style={{
              display: 'flex', flexDirection: 'column', gap: 3,
              padding: '12px 14px 16px', borderRadius: 6, border: 'none',
              background: active === i ? 'rgba(var(--rgb-c8a96e), 0.07)' : 'transparent',
              borderLeft: `2px solid ${active === i ? 'var(--c-c8a96e)' : 'transparent'}`,
              cursor: 'pointer', textAlign: 'left', transition: 'background 0.2s, border-color 0.2s',
              position: 'relative', overflow: 'hidden',
            }}
          >
            {/* 10s progress line under the active project */}
            {active === i && !reduced && (
              <span aria-hidden style={{ position: 'absolute', left: 14, right: 14, bottom: 6, height: 3, borderRadius: 2, background: 'rgba(var(--rgb-c8a96e), 0.15)', overflow: 'hidden' }}>
                <motion.span key={`${i}-${cycle}`}
                  initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                  transition={{ duration: PROJECT_MS / 1000, ease: 'linear' }}
                  style={{ display: 'block', width: '100%', height: '100%', background: 'var(--c-c8a96e)', transformOrigin: 'left' }} />
              </span>
            )}
            <span style={{ fontSize: 9, color: 'var(--c-c8a96e)', letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 700 }}>{p.year} · {p.type}</span>
            <motion.span
              animate={{ color: active === i ? 'var(--c-f2ede6)' : 'var(--c-686460)' }}
              style={{ fontSize: 14, fontWeight: 600, letterSpacing: '0.02em', transition: 'color 0.2s' }}
            >{p.title}</motion.span>
            <span style={{ fontSize: 11, color: active === i ? 'var(--c-7a766f)' : 'var(--c-333333)', transition: 'color 0.2s', lineHeight: 1.4 }}>{p.subtitle}</span>
          </motion.button>
        ))}
      </div>

      {/* Right: project detail */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={proj.id}
            initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18, overflow: 'hidden' }}
          >
            {/* Header */}
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: 11, color: 'var(--c-c8a96e)', border: '1px solid rgba(var(--rgb-c8a96e), 0.28)', borderRadius: 3, padding: '3px 10px', letterSpacing: '0.06em' }}>{proj.year}</span>
                  <span style={{ fontSize: 11, color: 'var(--c-484541)', border: '1px solid rgba(var(--rgb-ffffff), calc(0.07 * var(--ink-a)))', borderRadius: 3, padding: '3px 10px', letterSpacing: '0.04em' }}>{proj.scope}</span>
                  {proj.link && (
                    <a href={proj.link.href} target="_blank" rel="noopener noreferrer"
                      style={{ fontSize: 11, color: 'var(--t-0d0d0d)', background: 'var(--c-c8a96e)', borderRadius: 3, padding: '3px 10px', letterSpacing: '0.04em', textDecoration: 'none', fontWeight: 600 }}>
                      {proj.link.label} ↗
                    </a>
                  )}
                  {proj.repo && (
                    <a href={proj.repo} target="_blank" rel="noopener noreferrer"
                      style={{ fontSize: 11, color: 'var(--c-c8a96e)', border: '1px solid var(--c-c8a96e)', borderRadius: 3, padding: '2px 10px', letterSpacing: '0.04em', textDecoration: 'none', fontWeight: 600 }}>
                      GitHub ↗
                    </a>
                  )}
                </div>
                <h3 style={{ fontSize: 'clamp(20px, 2.5vw, 34px)', fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--c-f2ede6)', textTransform: 'uppercase', letterSpacing: '0.04em', lineHeight: 1, marginBottom: 6 }}>
                  {proj.title}
                </h3>
                <p style={{ fontSize: 13, color: 'var(--c-686460)', lineHeight: 1.5 }}>{proj.subtitle}</p>
              </div>
              {/* CSS mockup preview */}
              <motion.div
                key={proj.id + '-mockup'}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                style={{ width: 'clamp(110px, 14vw, 170px)', height: 'clamp(80px, 10vw, 120px)', flexShrink: 0 }}
              >
                <ProjectMockup id={proj.id} />
              </motion.div>
            </div>

            {/* Process bars */}
            <div>
              <p style={{ fontSize: 10, color: 'var(--t-252320)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 8 }}>Process Coverage</p>
              <div style={{ display: 'flex', gap: 6 }}>
                {PROCESS_LABELS.map((label, i) => (
                  <div key={label} style={{ flex: 1 }}>
                    <div style={{ height: 4, borderRadius: 2, background: 'var(--c-171717)', overflow: 'hidden', marginBottom: 5 }}>
                      {proj.process[i] && (
                        <motion.div
                          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: i * 0.1 }}
                          style={{ height: '100%', background: 'var(--c-c8a96e)', borderRadius: 2, transformOrigin: 'left' }}
                        />
                      )}
                    </div>
                    <p style={{ fontSize: 9, color: proj.process[i] ? 'var(--c-585450)' : 'var(--c-1e1e1e)', letterSpacing: '0.04em' }}>{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Contributions */}
            <div data-canvas-scroll style={{ flex: 1, overflow: 'auto', scrollbarWidth: 'none', overscrollBehavior: 'contain' }}>
              {proj.problem && <CaseStudyBlock proj={proj} />}
              <p style={{ fontSize: 10, color: 'var(--t-252320)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 12 }}>Contributions</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {proj.contributions.map((c, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.08 + i * 0.08 }}
                    style={{ display: 'flex', gap: 12 }}
                  >
                    <span style={{ flexShrink: 0, width: 22, height: 22, border: '1px solid rgba(var(--rgb-c8a96e), 0.22)', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: 'var(--c-c8a96e)', marginTop: 2 }}>{i + 1}</span>
                    <p style={{ fontSize: 'clamp(13px, 1.05vw, 15px)', color: 'var(--c-686460)', lineHeight: 1.72 }}>{c}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Outcome + tags */}
            <div style={{ paddingTop: 14, borderTop: '1px solid rgba(var(--rgb-ffffff), calc(0.05 * var(--ink-a)))', flexShrink: 0 }}>
              <p style={{ fontSize: 12, color: 'var(--c-585450)', lineHeight: 1.65, fontStyle: 'italic', marginBottom: 10 }}>
                <span style={{ color: 'var(--c-c8a96e)', fontStyle: 'normal', fontWeight: 700, marginRight: 7 }}>↳ Impact</span>
                {proj.outcome}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {proj.tags.map(tag => (
                  <span key={tag} style={{ fontSize: 11, color: 'var(--t-383330)', border: '1px solid rgba(var(--rgb-ffffff), calc(0.05 * var(--ink-a)))', borderRadius: 3, padding: '3px 9px' }}>{tag}</span>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
