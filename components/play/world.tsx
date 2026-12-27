'use client'

import { memo } from 'react'

/**
 * The game map: where each district sits, what is broken there, and its vector building.
 * Buildings are drawn once. `.pg-dist` renders them as a grey wireframe and `.pg-dist.done` in full
 * colour, purely by swapping the --c1/--c2/--c3/--ln variables in app/play/play.css.
 */
export const WORLD = { w: 4560, h: 2720 }
export const PLATE = { w: 860, h: 600 }
export const SPAWN = { x: 1235, y: 880 }

export interface District {
  id: string
  num: number
  label: string
  x: number
  y: number
  /** Short name of the UX flaw, shown on the prompt and the puzzle header */
  flaw: string
  color: string
  tint: string
  accent: string
}

export const DISTRICTS: District[] = [
  { id: 'about',      num: 1, label: 'About',      x: 720,  y: 640,  flaw: 'contrast',     color: '#ffcb2e', tint: '#ffe79a', accent: '#3d6bff' },
  { id: 'work',       num: 2, label: 'Work',       x: 1790, y: 560,  flaw: 'layout',       color: '#5b85ff', tint: '#bccdff', accent: '#ffcb2e' },
  { id: 'services',   num: 3, label: 'Services',   x: 2870, y: 660,  flaw: 'touch target', color: '#ff5b3a', tint: '#ffc6b8', accent: '#ffcb2e' },
  { id: 'process',    num: 4, label: 'Process',    x: 3840, y: 1330, flaw: 'user flow',    color: '#17b978', tint: '#aeedd1', accent: '#ff5b3a' },
  { id: 'experience', num: 5, label: 'Experience', x: 2920, y: 2030, flaw: 'clutter',      color: '#ff7ac2', tint: '#ffcfe8', accent: '#17b978' },
  { id: 'toolkit',    num: 6, label: 'Toolkit',    x: 1840, y: 2110, flaw: 'consistency',  color: '#19c3da', tint: '#b0edf5', accent: '#ff7ac2' },
  { id: 'contact',    num: 7, label: 'Contact',    x: 740,  y: 1990, flaw: 'error message', color: '#a4d92b', tint: '#def3ac', accent: '#ff5b3a' },
]

export const DISTRICT_MAP = new Map(DISTRICTS.map(d => [d.id, d]))

/* ── Buildings (viewBox 640 × 440) ─────────────────────────────────────────── */

function AboutBuilding() {
  return (
    <>
      <path className="k" d="M200 330h26v90h-26zM414 330h26v90h-26z" />
      <rect className="c1" x="90" y="30" width="460" height="306" rx="22" />
      <rect className="c3" x="122" y="62" width="190" height="242" rx="14" />
      {/* portrait */}
      <path className="navy" d="M134 304c4-56 34-78 83-78s79 22 83 78z" />
      <path className="dark" d="M195 232l22 32 22-32z" />
      <rect className="skin" x="200" y="200" width="34" height="38" rx="14" />
      <rect className="skin" x="176" y="112" width="82" height="106" rx="38" />
      <path className="dark" d="M176 172v18c0 22 18 36 41 36s41-14 41-36v-18c-8 14-14 17-24 16-10-4-24-4-34 0-10 1-16-2-24-16z" />
      <path className="dark" d="M172 152c-8-40 12-64 46-66 34 0 52 24 44 66-6-18-14-26-26-30-18 6-38 4-50-2-8 8-12 18-14 32z" />
      <path className="line" d="M205 202h24" style={{ stroke: '#fff' }} />
      <rect className="w" x="336" y="74" width="182" height="52" rx="10" />
      <text className="t" x="427" y="111" textAnchor="middle" fontSize="32">KISHAN</text>
      <rect className="w" x="336" y="146" width="182" height="20" rx="10" />
      <rect className="w" x="336" y="180" width="150" height="20" rx="10" />
      <rect className="w" x="336" y="214" width="168" height="20" rx="10" />
      <rect className="k" x="336" y="258" width="112" height="42" rx="21" />
    </>
  )
}

function WorkBuilding() {
  return (
    <>
      <rect className="c2" x="22" y="150" width="180" height="250" rx="16" />
      <rect className="w" x="44" y="174" width="136" height="70" rx="8" />
      <rect className="w" x="44" y="260" width="60" height="50" rx="8" />
      <rect className="w" x="120" y="260" width="60" height="50" rx="8" />
      <rect className="c1" x="44" y="326" width="136" height="50" rx="8" />
      <rect className="c3" x="462" y="110" width="156" height="290" rx="24" />
      <rect className="w" x="480" y="140" width="120" height="86" rx="10" />
      <path className="line" d="M490 206l26-30 24 18 46-40" />
      <rect className="w" x="480" y="242" width="120" height="36" rx="10" />
      <rect className="w" x="480" y="292" width="120" height="36" rx="10" />
      <rect className="k" x="510" y="348" width="60" height="28" rx="14" />
      <rect className="c1" x="130" y="30" width="380" height="370" rx="20" />
      <path className="line" d="M130 80h380" />
      <circle className="w" cx="160" cy="55" r="9" /><circle className="w" cx="188" cy="55" r="9" /><circle className="w" cx="216" cy="55" r="9" />
      <rect className="w" x="156" y="104" width="196" height="128" rx="10" />
      <path className="c3" d="M176 214v-40h24v40zM212 214v-70h24v70zM248 214v-54h24v54zM284 214v-86h24v86z" />
      <rect className="w" x="370" y="104" width="116" height="128" rx="10" />
      <circle className="c2" cx="428" cy="168" r="40" />
      <path className="c3" d="M428 168v-40a40 40 0 0 1 35 60z" />
      <rect className="w" x="156" y="250" width="330" height="30" rx="8" />
      <rect className="w" x="156" y="292" width="330" height="30" rx="8" />
      <path className="k" d="M286 400v-58h68v58z" />
    </>
  )
}

function ServicesBuilding() {
  return (
    <>
      <rect className="w" x="90" y="130" width="460" height="270" rx="10" />
      <rect className="c2" x="118" y="222" width="188" height="120" rx="10" />
      <path className="line" d="M118 300l56-46 44 34 34-24 54 42" />
      <circle className="c3" cx="270" cy="252" r="13" />
      <rect className="c1" x="420" y="226" width="98" height="174" rx="8" />
      <circle className="w" cx="438" cy="318" r="8" />
      <rect className="k" x="108" y="356" width="220" height="24" rx="8" />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <path key={i} className={i % 2 ? 'w' : 'c1'} d={`M${76 + i * 81.3} 96h81.3v74a40.6 34 0 0 1-81.3 0z`} />
      ))}
      <rect className="c3" x="170" y="18" width="300" height="84" rx="42" />
      <text className="t" x="320" y="73" textAnchor="middle" fontSize="36">BUTTON</text>
      <path className="k" style={{ stroke: '#fff' }} d="M438 66l12 58 14-20 24-2z" />
    </>
  )
}

function ProcessBuilding() {
  return (
    <>
      <path className="c2" d="M470 190V50h56v140z" />
      <circle className="w puff" cx="520" cy="24" r="18" /><circle className="w puff p2" cx="556" cy="8" r="24" />
      <path className="c1" d="M80 330V150l100-62v62l100-62v62l100-62v62h180v180z" />
      <rect className="w" x="112" y="190" width="70" height="56" rx="6" />
      <rect className="w" x="204" y="190" width="70" height="56" rx="6" />
      <rect className="w" x="296" y="190" width="70" height="56" rx="6" />
      <rect className="c3" x="404" y="190" width="124" height="56" rx="6" />
      <path className="line" d="M420 218h70m-18-14l18 14-18 14" />
      <rect className="k" x="30" y="330" width="580" height="56" rx="28" />
      {[0, 1, 2, 3, 4].map(i => <circle key={i} className="w" cx={66 + i * 127} cy="358" r="13" />)}
      <circle className="c3" cx="100" cy="302" r="26" />
      <rect className="w" x="190" y="276" width="52" height="52" rx="6" />
      <path className="c3" d="M320 274l30 54h-60z" />
      <rect className="c2" x="400" y="276" width="72" height="52" rx="26" />
      <path className="c1" d="M546 270l30 30-30 30-30-30z" />
    </>
  )
}

function ExperienceBuilding() {
  const steps = [0, 1, 2, 3]
  return (
    <>
      {steps.map(i => (
        <g key={i}>
          <rect className={i === 3 ? 'c1' : i % 2 ? 'c2' : 'w'} x={40 + i * 140} y={310 - i * 70} width="140" height={90 + i * 70} />
          <rect className={i === 3 ? 'w' : 'c1'} x={64 + i * 140} y={336 - i * 70} width="92" height="16" rx="8" />
        </g>
      ))}
      {[0, 1, 2].map(i => (
        <g key={i}>
          <path className="line" d={`M${110 + i * 140} ${310 - i * 70}v-70`} />
          <path className={i === 1 ? 'c1' : 'c3'} d={`M${110 + i * 140} ${240 - i * 70}l46 16-46 18z`} />
        </g>
      ))}
      <path className="line" d="M530 100V8" />
      <path className="c3" d="M530 8h78l-18 27 18 27h-78z" />
      <path className="k" d="M504 400v-74a26 26 0 0 1 52 0v74z" />
    </>
  )
}

function ToolkitBuilding() {
  return (
    <>
      <rect className="c1" x="60" y="220" width="250" height="180" rx="20" />
      <rect className="w" x="88" y="248" width="110" height="52" rx="26" />
      <circle className="k" cx="172" cy="274" r="17" />
      <path className="line" d="M92 352h186" /><circle className="c3" cx="220" cy="352" r="17" />
      <rect className="c3" x="216" y="248" width="66" height="52" rx="10" />
      <rect className="c2" x="326" y="260" width="140" height="140" rx="20" />
      <text className="t" x="396" y="354" textAnchor="middle" fontSize="70">Aa</text>
      <rect className="w" x="482" y="200" width="110" height="200" rx="20" />
      <rect className="c1" x="502" y="222" width="70" height="44" rx="8" /><rect className="c3" x="502" y="278" width="70" height="44" rx="8" /><rect className="c2" x="502" y="334" width="70" height="44" rx="8" />
      <rect className="c2" x="96" y="116" width="178" height="104" rx="16" />
      <path className="c3" d="M134 168l24-28 24 28-24 28zM190 168l24-28 24 28-24 28z" />
      {/* pen nib */}
      <path className="w" d="M396 20c14 58 54 88 54 134l-24 60h-60l-24-60c0-46 40-76 54-134z" />
      <path className="line" d="M396 40v96" /><circle className="k" cx="396" cy="146" r="11" />
      <rect className="c1" x="360" y="214" width="72" height="46" rx="8" />
    </>
  )
}

function ContactBuilding() {
  return (
    <>
      <path className="k" d="M284 300h72v110h-72z" />
      <path className="c1" d="M130 310V166a90 90 0 0 1 90-90h230a90 90 0 0 1 90 90v144z" />
      <path className="c2" d="M130 310V166a90 90 0 0 1 180 0v144z" />
      <rect className="k" x="164" y="176" width="112" height="22" rx="11" />
      <path className="line" d="M476 190v-120" />
      <path className="c3" d="M476 50h74v48h-74z" />
      <rect className="w" x="336" y="206" width="172" height="78" rx="10" />
      <text className="t" x="422" y="256" textAnchor="middle" fontSize="32">HELLO</text>
      <path className="w" d="M30 210h150v100H30z" />
      <path className="line" d="M30 212l75 58 75-58" />
      <circle className="c3" cx="180" cy="210" r="20" />
    </>
  )
}

const BUILDINGS: Record<string, () => React.JSX.Element> = {
  about: AboutBuilding, work: WorkBuilding, services: ServicesBuilding, process: ProcessBuilding,
  experience: ExperienceBuilding, toolkit: ToolkitBuilding, contact: ContactBuilding,
}

/* ── Scenery: "bezier trees" and interface bushes. Each belongs to a district and colours in with it ── */
type Prop = [district: string, kind: 'tree' | 'pine' | 'toggle' | 'gem', dx: number, dy: number, s: number]
const PROPS: Prop[] = [
  ['about', 'tree', -560, 60, 1.1], ['about', 'pine', -520, 260, 0.9], ['about', 'gem', 190, 430, 0.8], ['about', 'tree', -170, 440, 0.8],
  ['work', 'pine', -500, -160, 1], ['work', 'tree', 530, 250, 1], ['work', 'toggle', 150, 400, 1], ['work', 'pine', -260, 410, 0.8],
  ['services', 'tree', 560, -180, 1.2], ['services', 'gem', -330, 420, 0.8], ['services', 'pine', 620, 40, 0.9], ['services', 'toggle', 90, 400, 1],
  ['process', 'pine', 200, -440, 1.1], ['process', 'tree', -240, -430, 0.9], ['process', 'tree', 300, 450, 1.1], ['process', 'gem', -560, 40, 0.9],
  ['experience', 'tree', 540, 120, 1.1], ['experience', 'toggle', 30, -400, 1], ['experience', 'pine', 260, -420, 0.9], ['experience', 'gem', 680, 300, 1],
  ['toolkit', 'gem', -540, -270, 1], ['toolkit', 'tree', 220, -420, 1], ['toolkit', 'pine', -110, -415, 0.8], ['toolkit', 'toggle', -520, 240, 1],
  ['contact', 'tree', 300, -430, 1], ['contact', 'pine', -540, -150, 1.1], ['contact', 'toggle', -60, -410, 1], ['contact', 'tree', -550, 200, 0.9],
]

function Scenery({ kind }: { kind: Prop[1] }) {
  if (kind === 'tree') return (
    <>
      <path className="k" d="M70 112h20v72H70z" />
      <circle className="c1" cx="80" cy="72" r="54" />
      <path className="hand" d="M8 18h144" /><circle className="dot" cx="8" cy="18" r="6" /><circle className="dot" cx="152" cy="18" r="6" /><rect className="dot" x="73" y="11" width="14" height="14" />
    </>
  )
  if (kind === 'pine') return (
    <>
      <path className="k" d="M70 140h20v44H70z" />
      <path className="c2" d="M80 14l56 80H24z" /><path className="c1" d="M80 58l66 88H14z" />
    </>
  )
  if (kind === 'toggle') return (
    <><rect className="c1" x="20" y="100" width="120" height="64" rx="32" /><circle className="w" cx="108" cy="132" r="22" /></>
  )
  return <path className="c3" d="M80 60l24 24-24 24-24-24zM48 92l24 24-24 24-24-24zM112 92l24 24-24 24-24-24zM80 124l24 24-24 24-24-24z" />
}

/** Curved "prototype connections" that lead from one district to the next. */
function connector(a: District, b: District): string {
  const horizontal = Math.abs(a.x - b.x) > Math.abs(a.y - b.y) && Math.abs(a.x - b.x) > PLATE.w
  if (horizontal) {
    const dir = Math.sign(b.x - a.x)
    const x1 = a.x + dir * (PLATE.w / 2 + 8), x2 = b.x - dir * (PLATE.w / 2 + 26)
    const m = (x1 + x2) / 2
    return `M${x1} ${a.y}C${m} ${a.y} ${m} ${b.y} ${x2} ${b.y}`
  }
  return ''
}

export const World = memo(function World({ done, near }: { done: string[]; near: string | null }) {
  const cls = (id: string) => (done.includes(id) ? ' done' : '')
  const vars = (d: District) => ({ '--col': d.color, '--tint': d.tint, '--acc': d.accent }) as React.CSSProperties
  return (
    <>
      {DISTRICTS.map(d => (
        <div key={d.id} className={`pg-flood${cls(d.id)}`} style={{ left: d.x, top: d.y, background: d.tint }} />
      ))}

      <svg className="pg-paths" width={WORLD.w} height={WORLD.h} aria-hidden="true">
        <defs>
          <marker id="pg-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M1 1l7 4-7 4" fill="none" stroke="context-stroke" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        </defs>
        {DISTRICTS.slice(0, -1).map((d, i) => {
          const n = DISTRICTS[i + 1]
          // 3→4 and 4→5 turn the corner of the map, so they leave from the side and land on top/bottom
          const p = d.id === 'services' ? `M${d.x + 438} ${d.y + 60}C${n.x} ${d.y + 60} ${n.x} ${d.y + 120} ${n.x} ${n.y - 330}`
            : d.id === 'process' ? `M${d.x} ${d.y + 308}C${d.x} ${n.y} ${d.x - 120} ${n.y} ${n.x + 456} ${n.y}`
            : connector(d, n)
          return <path key={d.id} className={`pg-path${cls(d.id)}`} d={p} markerEnd="url(#pg-arrow)" />
        })}
      </svg>

      <div className={`pg-ground${done.length === DISTRICTS.length ? ' done' : ''}`} aria-hidden="true">
        Kishan<br />S. Patel
      </div>

      {PROPS.map(([id, kind, dx, dy, s], i) => {
        const d = DISTRICT_MAP.get(id)!
        return (
          <svg key={i} className={`pg-prop pg-art${cls(id)}`} viewBox="0 0 160 190" aria-hidden="true"
            style={{ ...vars(d), left: d.x + dx - 80 * s, top: d.y + dy - 95 * s, width: 160 * s, height: 190 * s }}>
            <Scenery kind={kind} />
          </svg>
        )
      })}

      {DISTRICTS.map(d => {
        const B = BUILDINGS[d.id]
        const isDone = done.includes(d.id)
        return (
          <button key={d.id} type="button" data-district={d.id}
            className={`pg-dist${cls(d.id)}${near === d.id ? ' near' : ''}`}
            style={{ ...vars(d), left: d.x - PLATE.w / 2, top: d.y - PLATE.h / 2, width: PLATE.w, height: PLATE.h }}
            aria-label={isDone ? `Open ${d.label}` : `${d.label}: fix the ${d.flaw}`}>
            <span className="pg-tag">{d.num} {d.label}</span>
            <i className="h tl" /><i className="h tr" /><i className="h bl" /><i className="h br" />
            <svg className="pg-art pg-building" viewBox="0 -20 640 460" aria-hidden="true"><B /></svg>
          </button>
        )
      })}
    </>
  )
})
