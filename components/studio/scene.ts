import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CONTACT_EMAIL, asset } from '@/lib/site'
import { CURRENT_ROLE, PROFILE, TIMELINE } from '@/lib/content'
import { PLAIN_SERVICES, PLAIN_STEPS } from './copy'

/**
 * Kishan's desk, in metres, with the desk top at y = 0 and the wall behind it.
 * Plain three.js, no React: StudioSite.tsx tells it which stop to show and it renders only when something
 * changes. Camera stops say what must stay in frame (w × h); the distance is worked out from the space the
 * text panel leaves free, so every stop fits on any screen.
 */
export interface Free { x: number; y: number; w: number; h: number }
export interface Studio {
  setProgress(p: number): void
  setPointer(x: number, y: number): void
  /** A picture; or a project title when it has no pictures; or, with neither, the welcome screen */
  setScreen(img: { src: string } | null, title?: string): void
  resize(w: number, h: number, free: Free): void
  /** Record player: spins and lets notes float up while the music plays */
  setPlaying(on: boolean): void
  /** Evening mode: daylight fades out, the desk lamp and the hanging lights come on */
  setNight(on: boolean): void
  /** The object behind this label gives a little hop */
  hop(id: string): void
  /** Screen position (px) of each labelled object */
  onFrame(cb: (labels: Record<string, { x: number; y: number }>, p: number) => void): void
  dispose(): void
}

const WALL_Z = -0.42
const deg = THREE.MathUtils.degToRad
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

// yaw/pitch: where the camera stands around the target.
// sun: [azimuth, height, strength, colour]; env: room brightness; lamp: desk-lamp strength.
const STOPS = [
  { t: V(0, 0.4, -0.15), yaw: 0, pitch: 7, w: 2.25, h: 1.12, sun: [-48, 34, 5.2, 0xffe2b8], env: 0.75, lamp: 0 },
  { t: V(-0.62, 0.15, -0.16), yaw: 9, pitch: 7, w: 0.44, h: 0.4, sun: [-44, 37, 5.2, 0xffe8c8], env: 0.8, lamp: 0 },
  { t: V(0, 0.33, -0.2), yaw: 0, pitch: 3, w: 0.7, h: 0.5, sun: [-36, 44, 4.6, 0xfff1dd], env: 0.8, lamp: 0 },
  { t: V(-0.52, 0.72, WALL_Z), yaw: 5, pitch: 0, w: 0.5, h: 0.5, sun: [-32, 42, 4.6, 0xfff6ea], env: 0.85, lamp: 0 },
  { t: V(0.5, 0, 0.17), yaw: 0, pitch: 58, w: 0.42, h: 0.32, sun: [-42, 40, 4.6, 0xfff0d8], env: 0.8, lamp: 0 },
  { t: V(0.69, 0.14, -0.2), yaw: -8, pitch: 6, w: 0.4, h: 0.38, sun: [-50, 27, 5, 0xffc98a], env: 0.65, lamp: 0 },
  { t: V(-0.47, 0.03, 0.17), yaw: 4, pitch: 34, w: 0.44, h: 0.3, sun: [-56, 19, 4.6, 0xffa25c], env: 0.5, lamp: 0.25 },
  { t: V(0.37, 0.1, 0.02), yaw: -6, pitch: 9, w: 0.4, h: 0.36, sun: [-60, 14, 0, 0xff8a50], env: 0.24, lamp: 1 },
]

/** Design tools: letters, background, ink. Used on the keycaps and in the monitor's dock */
const TOOL_KEYS: [string, string, string][] = [['F', '#1f2324', '#ff8a65'], ['Xd', '#470137', '#ff61f6'], ['Ai', '#330000', '#ff9a00'], ['Ps', '#001e36', '#31a8ff'], ['Ae', '#1f0040', '#b9a0ff']]

/** The official Figma logo (Figma-logo.svg from Kishan): colour and path of each part */
const FIGMA_LOGO: [string, string][] = [
  ['#0acf83', 'M50 300c27.6 0 50-22.4 50-50v-50H50c-27.6 0-50 22.4-50 50s22.4 50 50 50z'],
  ['#a259ff', 'M0 150c0-27.6 22.4-50 50-50h50v100H50c-27.6 0-50-22.4-50-50z'],
  ['#f24e1e', 'M0 50C0 22.4 22.4 0 50 0h50v100H50C22.4 100 0 77.6 0 50z'],
  ['#ff7262', 'M100 0h50c27.6 0 50 22.4 50 50s-22.4 50-50 50h-50V0z'],
  ['#1abcfe', 'M200 150c0 27.6-22.4 50-50 50s-50-22.4-50-50 22.4-50 50-50 50 22.4 50 50z'],
]

/** One tool mark centred on x, y; `size` is the letter height. Figma gets its real logo, the Adobe apps use their letters */
function drawTool(c: CanvasRenderingContext2D, label: string, ink: string, x: number, y: number, size: number, font: string) {
  if (label !== 'F') {
    c.fillStyle = ink; c.font = `600 ${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y)
    return
  }
  const k = (size * 1.41) / 300 // the logo is drawn on a 200 x 300 grid
  c.save(); c.translate(x - 100 * k, y - size * 0.03 - 150 * k); c.scale(k, k)
  FIGMA_LOGO.forEach(([color, d]) => { c.fillStyle = color; c.fill(new Path2D(d)) })
  c.restore()
}

/** Points the home-screen labels hang from, keyed by section id */
const ANCHORS: Record<string, THREE.Vector3> = {
  about: V(-0.62, 0.3, -0.16), work: V(0, 0.57, -0.2), services: V(-0.52, 0.955, WALL_Z), process: V(0.5, 0.02, 0.17),
  experience: V(0.7, 0.28, -0.2), toolkit: V(-0.47, 0.03, 0.2), contact: V(0.37, 0.2, 0.02),
  music: V(0.03, 0.955, WALL_Z), lights: V(0.8, 0.9, -0.3), // lights: replaced by the real lamp head below
}

export async function createStudio(canvas: HTMLCanvasElement, fonts: { body: string; hand: string }, light: boolean): Promise<Studio> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, light ? 1.5 : 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.95
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false // redrawn only when the light moves (see loop)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x7d9698)
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 20)

  let dirty = true
  let dead = false
  const invalidate = () => { dirty = true }

  /* ── Loading ─────────────────────────────────────────────── */
  const texLoader = new THREE.TextureLoader()
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const tex = async (name: string, rx = 1, ry = 1, color = false) => {
    const t = await texLoader.loadAsync(asset(name))
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(rx, ry)
    t.anisotropy = aniso
    if (color) t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  const gltf = new GLTFLoader()
  const model = async (name: string) => {
    const g = (await gltf.loadAsync(asset(`/studio/${name}/${name}.gltf`))).scene
    g.traverse(o => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true } })
    return g
  }
  await Promise.all([document.fonts.load(`600 40px ${fonts.body}`), document.fonts.load(`400 40px ${fonts.hand}`)]).catch(() => {})
  const [hdr, woodD, woodN, woodR, wallN, photo, plant, lamp, pens, clock] = await Promise.all([
    new HDRLoader().loadAsync(asset('/studio/room.hdr')),
    tex('/studio/wood_diff.jpg', 1, 1, true), tex('/studio/wood_nor.jpg'), tex('/studio/wood_rough.jpg'),
    tex('/studio/wall_nor.jpg', 4, 3), tex('/play/kishan.jpg', 1, 1, true),
    model('potted_plant_02'), model('desk_lamp_arm_01'), model('stationery_supplies'), model('wall_clock'),
  ])
  if (dead) throw new Error('disposed')

  const pmrem = new THREE.PMREMGenerator(renderer)
  hdr.mapping = THREE.EquirectangularReflectionMapping
  scene.environment = pmrem.fromEquirectangular(hdr).texture
  hdr.dispose(); pmrem.dispose()

  /* ── Helpers ─────────────────────────────────────────────── */
  const std = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p)
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  const rbox = (w: number, h: number, d: number, r: number, s = 4) => new RoundedBoxGeometry(w, h, d, s, r)
  const group = (x: number, y: number, z: number, ry = 0) => {
    const g = new THREE.Group()
    g.position.set(x, y, z); g.rotation.y = ry
    scene.add(g)
    return g
  }
  const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement('canvas')
    cv.width = w; cv.height = h
    draw(cv.getContext('2d')!)
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = aniso
    return t
  }
  // Soft dark patch where an object meets the desk; stands in for ambient occlusion
  const blob = paint(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 8, 64, 64, 64)
    g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.6, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  })
  const blobMat = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  const ground = (x: number, z: number, w: number, d: number, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMat)
    m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, 0.0008, z)
    scene.add(m)
  }

  // Speckled cream stoneware with a terracotta foot; the mug and the pencil cup are one set
  const pot = (() => {
    const map = paint(1024, 512, c => {
      c.fillStyle = '#efe9dc'; c.fillRect(0, 0, 1024, 512)
      let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 520; i++) { c.fillStyle = `rgba(92,66,44,${0.15 + rnd() * 0.4})`; c.beginPath(); c.arc(rnd() * 1024, rnd() * 512, 0.6 + rnd() * 1.7, 0, 7); c.fill() }
      const edge = (x: number) => 352 + Math.sin((x / 1024) * Math.PI * 4) * 7 + Math.sin((x / 1024) * Math.PI * 10 + 1) * 3
      c.beginPath(); c.moveTo(0, 512); for (let x = 0; x <= 1024; x += 8) c.lineTo(x, edge(x)); c.lineTo(1024, 512); c.fillStyle = '#b4532a'; c.fill()
      c.beginPath(); for (let x = 0; x <= 1024; x += 8) c.lineTo(x, edge(x)); c.strokeStyle = 'rgba(96,40,18,.55)'; c.lineWidth = 4; c.stroke()
    })
    const outside = std({ map, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
    const inside = std({ color: 0xefe9dc, roughness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.25, side: THREE.DoubleSide })
    /** r = outer radius, h = height, w = wall thickness */
    const make = (r: number, h: number, w: number, parent: THREE.Object3D) => {
      const lathe = (pts: number[][], m: THREE.Material) => add(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([a, b]) => new THREE.Vector2(a, b))).getSpacedPoints(72), 72), m, 0, 0, 0, parent)
      lathe([[r * 0.8, 0.0005], [r * 0.9, 0.002], [r * 0.965, 0.008], [r * 0.99, h * 0.3], [r, h * 0.65], [r, h - w], [r - w * 0.15, h - w * 0.35], [r - w * 0.5, h]], outside)
      lathe([[r - w * 0.5, h], [r - w * 0.85, h - w * 0.35], [r - w, h - w], [r - w, h * 0.5], [r - w * 1.2, 0.014], [r * 0.7, 0.007], [0.0001, 0.006]], inside)
    }
    return { make, inside }
  })()

  const parts: [string, number][] = [] // which scene children belong to which label, for the hop

  /* ── Room and desk ───────────────────────────────────────── */
  const wall = add(new THREE.PlaneGeometry(9, 5), std({ color: 0x86a3a3, roughness: 0.94, normalMap: wallN, normalScale: new THREE.Vector2(0.5, 0.5) }), 0, 1.2, WALL_Z)
  wall.castShadow = false
  const floor = add(new THREE.PlaneGeometry(9, 5), std({ color: 0x8a7462, roughness: 0.8 }), 0, -0.74, 1.8)
  floor.rotation.x = -Math.PI / 2
  const wood = std({ map: woodD, normalMap: woodN, roughnessMap: woodR, roughness: 0.75, clearcoat: 0.12, clearcoatRoughness: 0.45 })
  // The veneer runs vertically in the source image; turn it so the grain follows the desk
  for (const t of [woodD, woodN, woodR]) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; t.repeat.set(1, 1.6) }
  add(rbox(2.06, 0.036, 0.82, 0.006), wood, 0, -0.018, 0)
  const metal = std({ color: 0x23282a, roughness: 0.45, metalness: 0.7 })
  for (const x of [-0.94, 0.94]) for (const z of [-0.34, 0.34]) add(new THREE.CylinderGeometry(0.017, 0.012, 0.71, 20), metal, x, -0.39, z)

  /* ── Plant, clock, lamp ──────────────────────────────────── */
  plant.scale.setScalar(0.62); plant.position.set(-0.87, 0, -0.2); plant.rotation.y = 2.1
  scene.add(plant); ground(-0.87, -0.2, 0.36, 0.36)
  clock.position.set(0.56, 0.74, WALL_Z + 0.002)
  scene.add(clock)
  const hourHand = clock.getObjectByName('wall_clock_hours_hand')!, minuteHand = clock.getObjectByName('wall_clock_minute_hand')!, secondHand = clock.getObjectByName('wall_clock_second_hand')! as THREE.Mesh
  // The clock runs on India time for every visitor (UTC+5:30, no summer time), so the dial says so
  for (const h of [hourHand, minuteHand, secondHand]) h.castShadow = false // shadows aren't redrawn while it ticks
  const restSecond = (() => { // where the model's second hand points before we turn it: its farthest corner from the centre
    const p = secondHand.geometry.attributes.position; let best = 0, a = 0
    for (let k = 0; k < p.count; k++) { const l = Math.hypot(p.getX(k), p.getY(k)); if (l > best) { best = l; a = Math.atan2(p.getX(k), p.getY(k)) } }
    return a
  })()
  const dial = add(new THREE.PlaneGeometry(0.075, 0.0188), std({ map: paint(512, 128, c => { c.fillStyle = '#30383a'; c.font = `600 72px ${fonts.body}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('India time', 256, 66) }), transparent: true, roughness: 0.7, depthWrite: false }), 0, -0.052, 0.0276, clock)
  dial.castShadow = false
  lamp.position.set(0.93, 0.02, -0.3); lamp.rotation.y = Math.PI / 2 + 0.45
  scene.add(lamp)
  let bulb: THREE.MeshStandardMaterial | null = null
  lamp.traverse(o => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial && o.material.name.endsWith('_light')) {
      bulb = o.material; o.castShadow = false; bulb.emissive.set(0xffd9a0); bulb.emissiveMap = null
    }
  })

  parts.push(['about', scene.children.length])
  // Kishan's photo is shown in its own colours, not the room's, so the face stays clear in the evening too
  const photoMat = new THREE.MeshBasicMaterial({ map: photo, toneMapped: false })
  const mountMat = std({ color: 0xf4f3ef, roughness: 0.95, emissive: 0xfff0dc, emissiveIntensity: 0 })
  /* ── About: photo frame ──────────────────────────────────── */
  {
    const g = group(-0.62, 0.142, -0.16, deg(9)); g.rotation.x = deg(-7)
    const f = std({ color: 0x1c1f20, roughness: 0.42, clearcoat: 0.4 })
    const W = 0.23, H = 0.28, B = 0.016
    add(rbox(W, B, 0.018, 0.003), f, 0, H / 2 - B / 2, 0, g); add(rbox(W, B, 0.018, 0.003), f, 0, -H / 2 + B / 2, 0, g)
    add(rbox(B, H, 0.018, 0.003), f, -W / 2 + B / 2, 0, 0, g); add(rbox(B, H, 0.018, 0.003), f, W / 2 - B / 2, 0, 0, g)
    add(new THREE.BoxGeometry(W - 0.01, H - 0.01, 0.006), mountMat, 0, 0, -0.002, g)
    add(new THREE.PlaneGeometry(0.174, 0.174), photoMat, 0, 0.019, 0.0018, g)
    const leg = add(rbox(0.05, 0.2, 0.004, 0.001), f, 0, -0.035, -0.045, g); leg.rotation.x = deg(24)
    ground(-0.62, -0.175, 0.3, 0.12, deg(9))
  }

  parts.push(['work', scene.children.length])
  /* ── Work: monitor, keyboard, mouse ──────────────────────── */
  const alu = std({ color: 0xc6cbcd, roughness: 0.32, metalness: 0.95 })
  const dark = std({ color: 0x111415, roughness: 0.35, clearcoat: 0.6 })
  const screenCv = document.createElement('canvas'); screenCv.width = 1600; screenCv.height = 900
  const screenTex = new THREE.CanvasTexture(screenCv)
  screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = aniso
  {
    // Shaped like an Apple Studio Display: thin aluminium slab, even black border, one bent sheet as the stand
    const slab = (w: number, h: number, r: number, d: number, bevel: number) => {
      const q = new THREE.Shape(), x = w / 2 - bevel, y = h / 2 - bevel
      q.moveTo(-x + r, -y); q.lineTo(x - r, -y); q.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); q.lineTo(x, y - r); q.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
      q.lineTo(-x + r, y); q.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); q.lineTo(-x, -y + r); q.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
      return new THREE.ExtrudeGeometry(q, { depth: d - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 })
    }
    add(slab(0.65, 0.378, 0.011, 0.0195, 0.0016), alu, 0, 0.36, -0.2096)
    add(slab(0.6455, 0.3735, 0.0095, 0.0006, 0), std({ color: 0x07090a, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), 0, 0.36, -0.1918)
    const lens = add(new THREE.CircleGeometry(0.0021, 24), std({ color: 0x16222e, roughness: 0.1, clearcoat: 1 }), 0, 0.5408, -0.1911); lens.castShadow = false
    const s = add(new THREE.PlaneGeometry(0.622, 0.35), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), 0, 0.36, -0.1909)
    s.castShadow = s.receiveShadow = false
    const side = new THREE.Shape() // seen from the side: x = towards the visitor, y = up
    side.moveTo(-0.108, 0); side.lineTo(-0.262, 0); side.quadraticCurveTo(-0.288, 0, -0.2855, 0.026); side.lineTo(-0.252, 0.372); side.lineTo(-0.243, 0.372)
    side.lineTo(-0.2762, 0.028); side.quadraticCurveTo(-0.278, 0.009, -0.26, 0.009); side.lineTo(-0.108, 0.009); side.closePath()
    const stand = add(new THREE.ExtrudeGeometry(side, { depth: 0.196, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 2, curveSegments: 16 }), alu, 0.098, 0.0008, 0)
    stand.rotation.y = -Math.PI / 2; ground(0, -0.195, 0.28, 0.26)
    const hinge = add(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 32), alu, 0, 0.36, -0.228); hinge.rotation.z = Math.PI / 2

    // Magic Keyboard shape. Widths are in keys; letters are printed on one sheet just above the keys
    const U = 0.0196, KW = 14.5 * U, KZ = 0.13, KD = 6 * U
    const board = add(slab(KW + 0.0095, KD + 0.0095, 0.0075, 0.0066, 0.0008), alu, 0, 0.0014, KZ); board.rotation.x = -Math.PI / 2; ground(0, KZ, KW + 0.05, KD + 0.05)
    const one = (t: string): [string, number][] => t.split(' ').map(k => [k, 1])
    const layout: [string, number][][] = [
      [['esc', 1.5], ...one('F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'), ['', 1]],
      [...one('` 1 2 3 4 5 6 7 8 9 0 - ='), ['delete', 1.5]],
      [['tab', 1.5], ...one('Q W E R T Y U I O P [ ] \\')],
      [['caps', 1.75], ...one("A S D F G H J K L ; '"), ['return', 1.75]],
      [['shift', 2.25], ...one('Z X C V B N M , . /'), ['shift', 2.25]],
      [...one('fn control option'), ['command', 1.25], ['', 5], ['command', 1.25], ['option', 1], ['◀', 1], ['▲', 1], ['▶', 1]],
    ]
    const caps: THREE.BufferGeometry[] = [], PX = 128
    const print = paint(14.5 * PX, 6 * PX, c => {
      c.fillStyle = '#4a4f51'; c.textAlign = 'center'; c.textBaseline = 'middle'
      layout.forEach((row, r) => {
        let x = 0
        for (const [label, w] of row) {
          const arrow = '◀▲▶'.includes(label) && label !== '', half = arrow ? 0.5 : 1
          const key = (dz: number, d: number) => { const g = rbox(w * U - 0.0026, 0.0046, d * U - 0.0026, 0.0016, 2); g.translate((x + w / 2) * U - KW / 2, 0.0092, KZ - KD / 2 + (r + dz) * U); caps.push(g) }
          key(arrow ? 0.75 : 0.5, half); if (label === '▲') key(0.25, half)
          const big = label.length === 1 && !arrow
          c.font = `500 ${big ? 46 : arrow ? 22 : label.length > 3 ? 23 : 27}px ${fonts.body}`
          c.fillText(label === '▲' ? '▼' : label, (x + w / 2) * PX, (r + (arrow ? 0.75 : 0.52)) * PX); if (label === '▲') c.fillText('▲', (x + w / 2) * PX, (r + 0.25) * PX) 
          x += w
        }
      })
    })
    add(mergeGeometries(caps), std({ color: 0xf6f6f4, roughness: 0.5 }), 0, 0, 0); caps.forEach(g => g.dispose())
    const letters = add(new THREE.PlaneGeometry(KW, KD), std({ map: print, transparent: true, roughness: 0.6, depthWrite: false }), 0, 0.0117, KZ); letters.rotation.x = -Math.PI / 2; letters.castShadow = false

    // Magic Mouse shape: one low, seamless white arch on an aluminium base
    const mouse = group(0.215, 0, 0.13, deg(-4)), A = 0.0288, B = 0.0568, N = 3.4
    const SEG = 96, RING = 36, vtx: number[] = [], idx: number[] = []
    for (let r = 0; r <= RING; r++) for (let k = 0; k < SEG; k++) {
      const a = (k / SEG) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), e = Math.sin(((r / RING) * Math.PI) / 2) * (Math.abs(c) ** N + Math.abs(d) ** N) ** (-1 / N)
      const x = e * c, z = e * d, q = Math.min(1, Math.abs(x) ** N + Math.abs(z) ** N)
      vtx.push(A * x, 0.0066 + 0.0142 * (1 - 0.66 * z * z) * (1 - 0.16 * x * x) * (1 - q) ** 0.3, B * z)
      if (r < RING) { const m = r * SEG + k, n = r * SEG + ((k + 1) % SEG); idx.push(m, n, m + SEG, n, n + SEG, m + SEG) }
    }
    const shell = new THREE.BufferGeometry()
    shell.setAttribute('position', new THREE.Float32BufferAttribute(vtx, 3)); shell.setIndex(idx); shell.computeVertexNormals()
    add(shell, std({ color: 0xfafafa, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }), 0, 0, 0, mouse)
    const sole = new THREE.Shape(); for (let k = 0; k < 80; k++) { const a = (k / 80) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), e = 0.965 * (Math.abs(c) ** N + Math.abs(d) ** N) ** (-1 / N); sole[k ? 'lineTo' : 'moveTo'](A * e * c, B * e * d) }
    const base = add(new THREE.ExtrudeGeometry(sole, { depth: 0.0058, bevelEnabled: false }), alu, 0, 0.0068, 0, mouse); base.rotation.x = Math.PI / 2
    ground(0.215, 0.13, 0.084, 0.142, deg(-4))
  }

  parts.push(['services', scene.children.length])
  const cardMats: THREE.MeshPhysicalMaterial[] = []
  /* ── Services: paper cards taped to the wall ─────────────── */
  {
    // Deep colours with a big icon and bold white words: pale paper washes out in the sun and can't be read from the full view
    const cards: [string, string][] = [
      ['#0d5257', 'M4 20l1.2-4.6L16.4 4.2a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8 4 20zM14.4 6.2l3.4 3.4'], // pencil
      ['#a5330a', 'M4 5h16v11h-9l-4.5 4v-4H4zM8 9.2h8M8 12.2h5'], // speech bubble
      ['#5d2348', 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'], // eye
      ['#1f3d63', 'M9 9l11 4.2-4.9 1.9L13.2 20zM8.6 3v2.6M3 8.6h2.6M4.6 4.6l1.8 1.8M12.6 4.6l-1.8 1.8M4.6 12.6l1.8-1.8'], // click
    ]
    PLAIN_SERVICES.forEach((s, i) => {
      const map = paint(768, 768, c => {
        c.fillStyle = cards[i][0]; c.fillRect(0, 0, 768, 768)
        c.save(); c.translate(384 - 156, 96); c.scale(13, 13); c.strokeStyle = '#ffd08a'; c.lineWidth = 1.9; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(cards[i][1])); c.restore()
        c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 94px ${fonts.body}`
        s.card.split('\n').forEach((l, k) => c.fillText(l, 384, 530 + k * 108, 690))
      })
      const geo = new THREE.PlaneGeometry(0.19, 0.19, 1, 12)
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++) { const u = 0.5 - p.getY(k) / 0.19; p.setZ(k, 0.016 * u * u * u) } // the free bottom edge curls out
      geo.computeVertexNormals()
      const g = group(-0.52 + (i % 2 ? 0.112 : -0.112), 0.72 + (i < 2 ? 0.112 : -0.112), WALL_Z + 0.003)
      g.rotation.z = deg([-2.2, 1.6, 1.8, -1.4][i])
      const mat = std({ map, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 }); cardMats.push(mat)
      add(geo, mat, 0, 0, 0, g)
      const tape = add(new THREE.PlaneGeometry(0.06, 0.02), std({ color: 0xf5ead0, roughness: 0.6, transparent: true, opacity: 0.75 }), 0, 0.094, 0.002, g)
      tape.castShadow = false; tape.rotation.z = deg(i % 2 ? 3 : -4)
    })
  }

  parts.push(['process', scene.children.length])
  /* ── Process: open notebook ──────────────────────────────── */
  {
    const g = group(0.5, 0, 0.17, deg(-5))
    const PW = 0.158, PH = 0.225
    add(rbox(PW * 2 + 0.012, 0.004, PH + 0.01, 0.002), std({ color: 0x9c3d1a, roughness: 0.6 }), 0, 0.0022, 0, g)
    const page = (from: number, to: number, title: boolean) => paint(832, 1184, c => {
      c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, 832, 1184)
      c.fillStyle = 'rgba(70,95,110,.30)'
      for (let y = 40; y < 1184; y += 44) for (let x = 32; x < 832; x += 44) c.fillRect(x, y, 4, 4)
      c.fillStyle = '#20303a'; c.strokeStyle = '#c2410c'; c.lineWidth = 7; c.lineCap = 'round'
      let y = 130
      if (title) { c.font = `700 92px ${fonts.hand}`; c.fillText('How I work', 80, y + 10); c.beginPath(); c.moveTo(82, y + 44); c.quadraticCurveTo(300, y + 26, 520, y + 42); c.stroke(); y += 220 } else y += 60
      for (let i = from; i < to; i++) {
        c.beginPath(); c.ellipse(132, y, 54, 52, 0.2, 0.2, Math.PI * 2 + 0.05); c.stroke()
        c.font = `700 66px ${fonts.hand}`; c.textAlign = 'center'; c.fillText(String(i + 1), 132, y + 22); c.textAlign = 'left'
        c.font = `700 84px ${fonts.hand}`; c.fillText(PLAIN_STEPS[i].name, 224, y + 26)
        if (i < to - 1) { c.beginPath(); c.moveTo(132, y + 82); c.quadraticCurveTo(116, y + 130, 132, y + 184); c.moveTo(112, y + 160); c.lineTo(132, y + 186); c.lineTo(152, y + 160); c.stroke() }
        y += 272
      }
    })
    ;[page(0, 3, true), page(3, 5, false)].forEach((map, side) => {
      const geo = new THREE.PlaneGeometry(PW, PH, 24, 1)
      geo.rotateX(-Math.PI / 2)
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++) {
        const u = side ? p.getX(k) / PW + 0.5 : 0.5 - p.getX(k) / PW // 0 at the spine
        p.setY(k, 0.005 + 0.011 * Math.sin(Math.min(1, u * 2.4) * Math.PI * 0.5) * (1 - u * 0.62))
      }
      geo.computeVertexNormals()
      add(geo, std({ map, roughness: 0.95, side: THREE.DoubleSide }), (side ? 1 : -1) * PW / 2, 0, 0, g)
    })
    ground(0.5, 0.17, 0.4, 0.3, deg(-5))
    const pen = pens.getObjectByName('stationery_supplies_pen_fancy')!.clone()
    pen.position.set(0.09, 0.0195, 0.068); pen.rotation.set(0, deg(32), 0)
    g.add(pen)
  }

  parts.push(['experience', scene.children.length])
  /* ── Experience: one book per job, thicker = longer ───────── */
  {
    const T = [0.058, 0.026, 0.026, 0.05], H = [0.25, 0.215, 0.2, 0.235]
    const COL = ['#c2410c', '#e9e4d6', '#24383c', '#4c6b4f'], INK = ['#ffffff', '#24383c', '#ffffff', '#ffffff']
    let x = 0.6
    TIMELINE.forEach((job, i) => {
      const t = T[i] ?? 0.03, h = H[i] ?? 0.21, d = 0.16
      const cover = std({ color: COL[i % 4], roughness: 0.62 })
      const spine = paint(1024, Math.round((1024 * t) / h), c => {
        const w = c.canvas.width, k = c.canvas.height
        c.fillStyle = COL[i % 4]; c.fillRect(0, 0, w, k)
        c.fillStyle = INK[i % 4]; c.textBaseline = 'middle'
        c.fillRect(50, 0, 7, k); c.fillRect(w - 57, 0, 7, k)
        const years = job.period.match(/\d{4}/g) ?? []
        const when = job.period.includes('Present') ? `${years[0]} to now` : [...new Set(years)].join(' to ')
        c.font = `600 ${t > 0.04 ? 68 : 60}px ${fonts.body}`; c.fillText(job.role, 90, k / 2 + 3)
        c.font = `500 ${t > 0.04 ? 46 : 46}px ${fonts.body}`; c.textAlign = 'right'; c.fillText(when, w - 90, k / 2 + 3)
      })
      spine.center.set(0.5, 0.5); spine.rotation = Math.PI / 2 // text reads top to bottom
      const g = group(x + t / 2, 0, -0.2 + (i % 2) * 0.006)
      add(rbox(0.003, h, d, 0.001), cover, -t / 2 + 0.0015, h / 2, 0, g)
      add(rbox(0.003, h, d, 0.001), cover, t / 2 - 0.0015, h / 2, 0, g)
      add(rbox(t, h, 0.004, 0.0015), cover, 0, h / 2, d / 2, g)
      add(new THREE.PlaneGeometry(t * 0.94, h * 0.985), std({ map: spine, roughness: 0.6 }), 0, h / 2, d / 2 + 0.0022, g)
      add(new THREE.BoxGeometry(t - 0.006, h - 0.008, d - 0.008), std({ color: 0xefe8d8, roughness: 0.95 }), 0, h / 2, -0.001, g)
      x += t + 0.0015
    })
    ground((0.6 + x) / 2, -0.2, x - 0.6 + 0.08, 0.24)
  }

  parts.push(['toolkit', scene.children.length])
  /* ── Tools: pencil cup and five keycaps ──────────────────── */
  {
    const CUP_R = 0.038, CUP_H = 0.092, cup = group(-0.345, 0, 0.07)
    pot.make(CUP_R, CUP_H, 0.0036, cup); ground(-0.345, 0.07, 0.14, 0.14)
    const wd = std({ color: 0xe3b983, roughness: 0.75 }), steel = std({ color: 0xc9cdce, roughness: 0.3, metalness: 0.9 })
    // Each tool stands on the cup floor and leans on the rim, so nothing floats or crosses. [angle, radius of the tool]
    const lean = (angle: number, r: number) => {
      const t = new THREE.Group(), a = deg(angle), dir = V(Math.cos(a), 0, Math.sin(a))
      const foot = dir.clone().multiplyScalar(0.013).setY(0.008), rim = dir.clone().multiplyScalar(CUP_R - 0.0036 - r).setY(CUP_H)
      t.position.copy(foot); t.quaternion.setFromUnitVectors(V(0, 1, 0), rim.sub(foot).normalize()); cup.add(t)
      return t
    }
    const rod = (t: THREE.Object3D, r0: number, r1: number, from: number, to: number, m: THREE.Material, sides = 24) => add(new THREE.CylinderGeometry(r1, r0, to - from, sides), m, 0, (from + to) / 2, 0, t)
    ;([[205, 0xd9531e, 0.152], [262, 0xf0b429, 0.166], [318, 0x2f6f73, 0.146]] as const).forEach(([a, color, L]) => { // sharpened pencils
      const t = lean(a, 0.0042), lead = std({ color: 0x2b2b2b, roughness: 0.5 })
      const body = rod(t, 0.0042, 0.0042, 0, L, std({ color, roughness: 0.4, clearcoat: 0.5, flatShading: true }), 6); body.rotation.y = a
      rod(t, 0.0041, 0.0011, L, L + 0.0155, wd); rod(t, 0.0011, 0.0002, L + 0.0155, L + 0.0195, lead)
    })
    { // fineliner with its cap on
      const t = lean(20, 0.0047), ink = std({ color: 0x1d2526, roughness: 0.35, clearcoat: 0.5 })
      rod(t, 0.0045, 0.0045, 0, 0.112, std({ color: 0xf2f0ea, roughness: 0.4 })); rod(t, 0.005, 0.0047, 0.112, 0.152, ink); rod(t, 0.0047, 0.003, 0.152, 0.1545, ink)
      add(rbox(0.0022, 0.03, 0.0016, 0.0007), ink, 0, 0.134, 0.0062, t)
    }
    { // paint brush
      const t = lean(150, 0.0036)
      rod(t, 0.0022, 0.0038, 0, 0.12, std({ color: 0x7a2e16, roughness: 0.35, clearcoat: 0.6 })); rod(t, 0.0038, 0.0046, 0.12, 0.139, steel)
      add(new THREE.LatheGeometry([[0.0044, 0], [0.0056, 0.007], [0.0046, 0.015], [0.002, 0.022], [0.0001, 0.0245]].map(([x, y]) => new THREE.Vector2(x, y)), 24), std({ color: 0x3b2a20, roughness: 0.95, side: THREE.DoubleSide }), 0, 0.139, 0, t)
    }
    { // steel ruler, standing at the back
      const t = lean(285, 0.001), marks = paint(128, 1024, c => {
        c.fillStyle = '#cfd3d3'; c.fillRect(0, 0, 128, 1024); c.fillStyle = '#2a3233'; c.font = `600 26px ${fonts.body}`
        for (let k = 0; k < 80; k++) { const y = 1010 - k * 12.6; c.fillRect(0, y, k % 5 ? 20 : k % 10 ? 32 : 46, 2.4); if (k % 10 === 0 && k) c.fillText(String(k / 10), 54, y + 9) }
      })
      t.rotateY(deg(-8))
      const face = std({ map: marks, roughness: 0.32, metalness: 0.6 })
      add(new THREE.BoxGeometry(0.021, 0.176, 0.0011), [steel, steel, steel, steel, face, face], 0, 0.088, 0, t)
    }
    TOOL_KEYS.forEach(([label, bg, ink], i) => {
      const map = paint(256, 256, c => {
        drawTool(c, label, ink, 128, 134, label === 'F' ? 158 : 134, fonts.body)
      })
      const geo = rbox(0.056, 0.034, 0.056, 0.006, 5)
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++) { const s = 1 - 0.2 * (p.getY(k) / 0.034 + 0.5); p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s) }
      geo.computeVertexNormals()
      const row = i < 3 ? 0 : 1
      const cx = -0.54 + (row ? (i - 3) * 0.066 + 0.033 : i * 0.066) - 0.02, cz = 0.14 + row * 0.066
      const g = group(cx, 0.0175, cz, deg([-3, 2, 4, -4, 3][i]))
      add(geo, std({ color: bg, roughness: 0.5, clearcoat: 0.25 }), 0, 0, 0, g)
      const top = add(new THREE.PlaneGeometry(0.036, 0.036), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), 0, 0.01715, 0, g) // unlit, so logos keep their true colours in shade
      top.rotation.x = -Math.PI / 2; top.castShadow = top.receiveShadow = false
      ground(cx, cz, 0.085, 0.085)
    })
  }

  let phoneTime: (t: number) => void = () => {}
  parts.push(['contact', scene.children.length])
  /* ── Contact: phone on a stand, and a mug ────────────────── */
  {
    const g = group(0.37, 0, 0.02, deg(-6))
    add(rbox(0.09, 0.022, 0.07, 0.006), wood, 0, 0.011, 0, g); ground(0.37, 0.02, 0.15, 0.13)
    const p = new THREE.Group(); p.position.set(0, 0.099, -0.004); p.rotation.x = deg(-14); g.add(p)
    // Modelled after a current iPhone (no logo): flat titanium sides, evenly rounded glass, side buttons
    const slab = (w: number, h: number, r: number) => {
      const o = new THREE.Shape(), x = w / 2, y = h / 2
      o.moveTo(-x + r, -y); o.lineTo(x - r, -y); o.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); o.lineTo(x, y - r); o.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
      o.lineTo(-x + r, y); o.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); o.lineTo(-x, -y + r); o.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
      return o
    }
    const titanium = std({ color: 0xb9b2a7, roughness: 0.34, metalness: 0.85 })
    const body = new THREE.ExtrudeGeometry(slab(0.076, 0.1616, 0.0117), { depth: 0.0062, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 4, curveSegments: 20 })
    body.translate(0, 0, -0.0031)
    add(body, [std({ color: 0x050607, roughness: 0.2, clearcoat: 0.8 }), titanium], 0, 0, 0, p)
    ;[[1, 0.028, 0.02], [-1, 0.05, 0.006], [-1, 0.034, 0.012], [-1, 0.018, 0.012]].forEach(([side, y, h]) => add(rbox(0.0014, h, 0.0028, 0.0006), titanium, side * 0.0389, y, 0, p))
    const SW = 0.0726, SH = 0.1582, glass = new THREE.ShapeGeometry(slab(SW, SH, 0.0102), 20), q = glass.attributes.position
    for (let k = 0; k < q.count; k++) glass.attributes.uv.setXY(k, q.getX(k) / SW + 0.5, q.getY(k) / SH + 0.5)
    const map = paint(720, 1569, () => {})
    // Lock screen with the time in Ahmedabad; redrawn once a minute
    let minute = -1
    phoneTime = t => {
      const now = Math.floor(t / 60); if (now === minute) return
      minute = now
      const c = (map.image as HTMLCanvasElement).getContext('2d')!, d = new Date(t * 1000), f = (w: number, px: number) => { c.font = `${w} ${px}px ${fonts.body}` }
      const dot = (x: number, y: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
      const box = (x: number, y: number, w: number, h: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
      const sky = c.createLinearGradient(0, 0, 0, 1569); sky.addColorStop(0, '#17363d'); sky.addColorStop(0.45, '#3f7276'); sky.addColorStop(0.8, '#e9a25c')
      c.fillStyle = sky; c.fillRect(0, 0, 720, 1569)
      dot(360, 1130, 330, 'rgba(255,214,150,.18)'); dot(360, 1130, 265, 'rgba(255,196,120,.28)'); dot(360, 1130, 200, '#f3a552')
      ;[['#b7502a', 1130, 38, 0.0085, 0.6], ['#7c3322', 1250, 34, 0.011, 2.6], ['#3b1f24', 1370, 26, 0.013, 4.4]].forEach(([color, y, amp, freq, shift]) => {
        c.fillStyle = color as string; c.beginPath(); c.moveTo(0, 1569)
        for (let x = 0; x <= 720; x += 8) c.lineTo(x, (y as number) + Math.sin(x * (freq as number) + (shift as number)) * (amp as number))
        c.lineTo(720, 1569); c.fill()
      })
      // Camera cut-out, signal, Wi-Fi and battery
      box(255, 32, 210, 62, 31, '#000'); dot(432, 63, 12, '#10202c')
      ;[12, 19, 26, 33].forEach((h, k) => box(516 + k * 12, 80 - h, 8, h, 3, '#fff'))
      c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'
      ;[12, 24].forEach(r => { c.beginPath(); c.arc(594, 76, r, -Math.PI * 0.75, -Math.PI * 0.25); c.stroke() }); dot(594, 75, 4.5, '#fff')
      c.lineWidth = 3; c.beginPath(); c.roundRect(628, 50, 52, 28, 9); c.stroke(); box(633, 55, 36, 18, 5, '#fff'); box(683, 59, 4, 10, 2, '#fff')
      // Date and time
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'
      f(600, 44); c.fillText(d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }), 360, 200)
      f(600, 212); c.fillText(`${d.getUTCHours() % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}`, 360, 386)
      f(600, 36); c.fillStyle = 'rgba(255,255,255,.88)'; c.fillText('Ahmedabad, India', 360, 446)
      // Message
      box(28, 640, 664, 372, 60, 'rgba(255,255,255,.96)')
      box(64, 676, 104, 104, 26, '#1c7ff2'); box(82, 702, 68, 52, 9, '#fff')
      c.strokeStyle = '#1c7ff2'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(86, 708); c.lineTo(116, 733); c.lineTo(146, 708); c.stroke()
      c.textAlign = 'left'; c.fillStyle = '#1d2526'; f(700, 50); c.fillText('Let’s talk', 196, 722)
      c.fillStyle = '#4c5859'; f(500, 38); c.fillText('Tell me about your idea', 196, 772)
      c.textAlign = 'center'; box(64, 818, 592, 3, 1, '#d5dcdb'); c.fillStyle = '#4c5859'
      f(500, 38); c.fillText('Email me at', 360, 882); c.fillStyle = '#b23a08'; f(700, 48); c.fillText(CONTACT_EMAIL, 360, 948, 600)
      box(240, 1534, 240, 10, 5, '#fff')
      map.needsUpdate = true
    }
    const s = add(glass, new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 0, 0.0042, p)
    s.castShadow = s.receiveShadow = false

    const mug = group(0.245, 0, -0.03, deg(35))
    pot.make(0.0415, 0.092, 0.004, mug)
    const grip = new THREE.CatmullRomCurve3([V(0.038, 0.077, 0), V(0.052, 0.0795, 0), V(0.0665, 0.071, 0), V(0.0695, 0.055, 0), V(0.061, 0.039, 0), V(0.049, 0.0335, 0), V(0.038, 0.0325, 0)])
    const handle = add(new THREE.TubeGeometry(grip, 60, 0.0046, 18), pot.inside, 0, 0, 0, mug); handle.scale.z = 1.5
    const brew = paint(256, 256, c => { const g = c.createRadialGradient(128, 128, 40, 128, 128, 128); g.addColorStop(0, '#2c150a'); g.addColorStop(0.82, '#3a1d0e'); g.addColorStop(0.95, '#8a5a30'); g.addColorStop(1, '#a87443'); c.fillStyle = g; c.fillRect(0, 0, 256, 256) })
    const coffee = add(new THREE.CircleGeometry(0.0376, 56), std({ map: brew, roughness: 0.14, clearcoat: 0.6 }), 0, 0.08, 0, mug); coffee.rotation.x = -Math.PI / 2
    ground(0.245, -0.03, 0.13, 0.13)
  }

  const hops: Record<string, THREE.Group> = {}
  parts.map(([id, from], i) => [id, scene.children.slice(from, parts[i + 1]?.[1])] as const).forEach(([id, items]) => {
    const g = new THREE.Group()
    items.forEach(o => { if (!(o instanceof THREE.Mesh && o.material === blobMat)) g.add(o) }) // contact shadows stay on the desk
    scene.add(g); hops[id] = g
  })

  /* ── Wall: painted sunrise, hanging lights, record player ── */
  const mural = (geo: THREE.BufferGeometry, color: number, x: number, y: number, layer: number) => {
    const m = add(geo, std({ color, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer }), x, y, WALL_Z + layer * 0.0004)
    m.castShadow = false
  }
  ;([[0.86, 0xa9b9ae], [0.72, 0xd8b98a], [0.58, 0xe0924f]] as const).forEach(([r, color], i) => mural(new THREE.CircleGeometry(r, 96), color, 0.03, 0.56, i + 1))
  ;([[0x5f8583, 0.3, 0.075, 2.1, 0.6], [0x466b6c, 0.13, 0.06, 2.9, 2.4]] as const).forEach(([color, y, amp, freq, shift], i) => {
    const hill = new THREE.PlaneGeometry(8.8, 1, 176, 1), q = hill.attributes.position
    for (let k = 0; k < q.count; k++) { const x = q.getX(k); q.setY(k, q.getY(k) < 0 ? -0.8 : y + Math.sin(x * freq + shift) * amp + Math.sin(x * freq * 0.43 + shift * 2) * amp * 0.8) }
    mural(hill, color, 0, 0, i + 4)
  })

  const glow = paint(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) })
  const bulbs: THREE.Vector3[] = []
  {
    const pins = [-1.75, -0.6, 0.62, 1.75], line: THREE.Vector3[] = []
    pins.slice(1).forEach((b, i) => { const a = pins[i]; for (let k = 0; k < 24; k++) { const f = k / 24; line.push(V(a + (b - a) * f, 1.27 - 0.5 * f * (1 - f), WALL_Z + 0.02)) } })
    line.push(V(1.75, 1.27, WALL_Z + 0.02))
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 240, 0.0017, 6), std({ color: 0x2a2f30, roughness: 0.8 }), 0, 0, 0)
    line.forEach((p, i) => { if (i % 4 === 2) bulbs.push(p.clone().setY(p.y - 0.03)) })
  }
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffb45e, roughness: 0.3 })
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0125, 20, 14), bulbMat, bulbs.length), socket = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.005, 0.006, 0.017, 12), std({ color: 0x2a2f30, roughness: 0.6 }), bulbs.length)
  bulbs.forEach((p, i) => { bulbMesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p)); socket.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y + 0.018, p.z)) })
  const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints(bulbs), new THREE.PointsMaterial({ map: glow, color: 0xffb765, size: 0.2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
  const cosy = new THREE.PointLight(0xffb46a, 0, 3.2, 1.6); cosy.position.set(0, 1.1, 0.1)
  scene.add(bulbMesh, socket, halo, cosy)

  const deck = group(0.03, 0.81, WALL_Z + 0.012), disc = new THREE.Group(), arm = new THREE.Group()
  {
    add(rbox(0.29, 0.262, 0.024, 0.008), wood, 0, 0, 0, deck)
    const spin = paint(1024, 1024, c => {
      c.fillStyle = '#121414'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512)
      for (let r = 210; r < 505; r += 5) { c.strokeStyle = `rgba(255,255,255,${r % 65 < 5 ? 0.02 : 0.05 + (r % 15) / 300})`; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke() }
      c.fillStyle = '#e0672b'; c.beginPath(); c.arc(0, 0, 190, 0, 7); c.fill(); c.fillStyle = '#f6d9a8'; c.beginPath(); c.arc(0, 0, 190, 0, Math.PI); c.fill()
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 62px ${fonts.body}`; c.fillText('Desk music', 0, -70); c.fillStyle = '#7a2e16'; c.font = `600 40px ${fonts.body}`; c.fillText('by Leberch', 0, 96)
      c.fillStyle = '#d8dcdc'; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill()
    })
    disc.position.set(-0.022, 0, 0.0165); deck.add(disc)
    add(new THREE.CylinderGeometry(0.107, 0.107, 0.004, 80), std({ color: 0x121414, roughness: 0.4 }), 0, 0, 0, disc).rotation.x = Math.PI / 2
    const face = add(new THREE.CircleGeometry(0.1065, 80), std({ map: spin, roughness: 0.34, clearcoat: 0.5 }), 0, 0, 0.0023, disc); face.castShadow = false
    // The shine stays still while the record turns under it
    const sheen = add(new THREE.CircleGeometry(0.105, 64), new THREE.MeshBasicMaterial({ map: paint(512, 512, c => { const g = c.createConicGradient(0.5, 256, 256); for (let k = 0; k <= 8; k++) g.addColorStop(k / 8, k % 4 === 1 ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 512, 512); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(256, 256, 98, 0, 7); c.fill() }), transparent: true, depthWrite: false }), -0.022, 0, 0.0195, deck)
    sheen.castShadow = sheen.receiveShadow = false
    arm.position.set(0.115, 0.088, 0.024); deck.add(arm)
    add(new THREE.CylinderGeometry(0.0125, 0.0145, 0.016, 32), alu, 0, 0, -0.004, arm).rotation.x = Math.PI / 2
    add(new THREE.CylinderGeometry(0.0023, 0.0023, 0.135, 12), alu, 0, -0.066, 0.004, arm); add(rbox(0.011, 0.026, 0.008, 0.002), dark, 0, -0.14, 0.002, arm)
    add(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 32), std({ color: 0xe0672b, roughness: 0.4 }), 0.115, -0.105, 0.015, deck).rotation.x = Math.PI / 2
  }
  // Soft sprites: coffee steam, and notes that float up from the record
  const sprite = (map: THREE.Texture, color: number) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false })); scene.add(p); return p }
  const steam = [0, 1, 2, 3].map(() => sprite(glow, 0xffffff))
  const noteTex = [1, 2].map(kind => paint(128, 128, c => {
    c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 9
    const head = (x: number, y: number) => { c.beginPath(); c.ellipse(x, y, 17, 13, -0.4, 0, 7); c.fill() }
    if (kind === 1) { head(50, 98); c.beginPath(); c.moveTo(63, 96); c.lineTo(63, 24); c.quadraticCurveTo(70, 46, 92, 56); c.stroke() }
    else { head(34, 100); head(88, 90); c.beginPath(); c.moveTo(47, 98); c.lineTo(47, 34); c.lineTo(101, 24); c.lineTo(101, 88); c.stroke(); c.lineWidth = 16; c.beginPath(); c.moveTo(47, 40); c.lineTo(101, 30); c.stroke() }
  }))
  const notes = [0, 1, 2, 3].map(i => sprite(noteTex[i % 2], [0xfff6e6, 0x1f3a3d, 0xfff6e6, 0xb23a08][i]))

  /* ── Light: sun through a window, plus the desk lamp ─────── */
  const sun = new THREE.DirectionalLight(0xffffff, 4)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(light ? 2048 : 4096)
  Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.5, bottom: -1.5, near: 0.1, far: 7 })
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.004; sun.shadow.radius = 5
  scene.add(sun, sun.target)
  sun.target.position.set(0, 0.3, -0.2)
  // An invisible wall with window panes cut out: it only casts the shadow of the window frame
  const pane = new THREE.Shape([[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => new THREE.Vector2(a, b)))
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x0 = -0.98 + i * 0.67, y0 = -0.62 + j * 0.72
    pane.holes.push(new THREE.Path([[x0, y0], [x0 + 0.62, y0], [x0 + 0.62, y0 + 0.67], [x0, y0 + 0.67]].map(([a, b]) => new THREE.Vector2(a, b))))
  }
  const windowFrame = new THREE.Mesh(new THREE.ShapeGeometry(pane), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }))
  windowFrame.castShadow = true
  scene.add(windowFrame)

  const spot = new THREE.SpotLight(0xffc98a, 0, 3, deg(58), 0.75, 1.6)
  spot.castShadow = true; spot.shadow.mapSize.setScalar(1024); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.006; spot.shadow.radius = 6; spot.shadow.camera.near = 0.06
  scene.add(spot, spot.target)
  // The lamp's bulb end, found from the model so the light really comes out of the shade
  lamp.updateMatrixWorld(true)
  const head = new THREE.Vector3()
  lamp.traverse(o => { if (o instanceof THREE.Mesh && o.material === bulb) { o.geometry.computeBoundingBox(); o.geometry.boundingBox!.getCenter(head).applyMatrix4(o.matrixWorld) } })
  spot.position.copy(head).y -= 0.03
  spot.target.position.set(0.42, 0, 0.06)
  ANCHORS.lights.copy(head).add(V(0, 0.1, 0))

  /* ── State → picture ─────────────────────────────────────── */
  let W = 1, H = 1, free: Free = { x: 0, y: 0, w: 1, h: 1 }
  let playing = false, turn = 0, armAt = 0, nightGoal = 0, night = 0, still = 0, shown = 0
  const jump: Record<string, number> = {}
  let goal = 0, cur = 0, px = 0, py = 0, cx = 0, cy = 0
  const cA = new THREE.Color(), cB = new THREE.Color()
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const tan = Math.tan(deg(camera.fov / 2))

  const pose = (s: (typeof STOPS)[number]) => {
    // Distance at which w × h fills the free area. The camera's fov spans the full canvas height.
    const dist = Math.max((s.h * H) / free.h, (s.w * H) / free.w) / (2 * tan) * 1.06
    const y = deg(s.yaw), p = deg(s.pitch)
    return V(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(dist).add(s.t)
  }

  const apply = () => {
    const i = Math.min(STOPS.length - 2, Math.floor(cur)), a = STOPS[i], b = STOPS[i + 1]
    const f = cur - i, k = f * f * (3 - 2 * f), mix = (m: number, n: number) => m + (n - m) * k
    const target = a.t.clone().lerp(b.t, k)
    camera.position.copy(pose(a)).lerp(pose(b), k)
    // Ease back a little mid-move so the camera glides over the desk instead of cutting through objects
    camera.position.add(V(0, 0.1, 0.32).multiplyScalar(Math.sin(k * Math.PI)))
    const d = camera.position.distanceTo(target)
    camera.position.x += cx * d * 0.035; camera.position.y -= cy * d * 0.022
    camera.lookAt(target)
    camera.setViewOffset(W, H, W / 2 - (free.x + free.w / 2), H / 2 - (free.y + free.h / 2), W, H)

    const az = deg(mix(a.sun[0], b.sun[0])), el = deg(mix(a.sun[1], b.sun[1]))
    const dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    sun.position.copy(sun.target.position).addScaledVector(dir, 4)
    windowFrame.position.copy(sun.target.position).addScaledVector(dir, 2.6)
    windowFrame.lookAt(sun.position)
    sun.intensity = mix(a.sun[2], b.sun[2]) * (1 - night)
    sun.color.copy(cA.set(a.sun[3])).lerp(cB.set(b.sun[3]), k)
    // Never toggle light.visible: changing the number of lights recompiles every material and freezes the page
    const env = mix(a.env, b.env)
    scene.environmentIntensity = env + (Math.min(env, 0.2) - env) * night
    const lampOn = Math.max(night, mix(a.lamp, b.lamp))
    photoMat.color.setRGB(1 - lampOn * 0.04, 1 - lampOn * 0.08, 1 - lampOn * 0.14); mountMat.emissiveIntensity = lampOn * 0.5 // a touch warmer by lamplight
    cardMats.forEach(m => { m.emissiveIntensity = lampOn * 0.75 }) // keeps the cards readable in the evening
    bulbMat.emissiveIntensity = 0.25 + lampOn * 3.2; halo.material.opacity = lampOn * 0.55; cosy.intensity = lampOn * 1.1
    spot.intensity = lampOn * 5
    if (bulb) bulb.emissiveIntensity = lampOn * 6
    const t = Math.floor(Date.now() / 1000) + 19800 // seconds, shifted to India
    // The model's hour and minute hands rest at about 10:10
    hourHand.rotation.z = -(((t % 43200) / 43200) * Math.PI * 2 - deg(305.5))
    minuteHand.rotation.z = -(((t % 3600) / 3600) * Math.PI * 2 - deg(57.4))
    secondHand.rotation.z = -(((t % 60) / 60) * Math.PI * 2 - restSecond)
    phoneTime(t)
  }

  let report: Parameters<Studio['onFrame']>[0] = () => {}
  let raf = 0, last = performance.now(), lit = -1
  const v = new THREE.Vector3(), view = new THREE.Frustum(), m4 = new THREE.Matrix4(), clockBall = new THREE.Sphere(clock.position, 0.17)
  const mugBall = new THREE.Sphere(V(0.245, 0.12, -0.03), 0.1), deckBall = new THREE.Sphere(V(0.03, 0.85, WALL_Z), 0.25)
  let tick = 0, phoneMinute = 0, clockT = 0
  secondHand.visible = !calm
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.12, (now - last) / 1000); last = now
    const e = calm ? 1 : 1 - Math.exp(-dt * 6)
    const want = calm ? Math.round(goal) : goal
    if (Math.abs(want - cur) > 0.0004 || Math.abs(px - cx) + Math.abs(py - cy) > 0.002) {
      cur += (want - cur) * e; cx += (px - cx) * e * 0.6; cy += (py - cy) * e * 0.6
      dirty = true
    }
    // One redraw per second while the clock is in view (per minute, without a second hand, for reduced motion)
    const beat = Math.floor(Date.now() / (calm ? 60000 : 1000))
    // Living details: steam always, the record and its notes while music plays. 30 pictures a second is plenty.
    if (!calm && !document.hidden) {
      still += dt
      const near = view.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      const mugSeen = near.intersectsSphere(mugBall), deckSeen = near.intersectsSphere(deckBall) && (playing || armAt > 0.001)
      if (still > (light ? 0.048 : 0.03) && (mugSeen || deckSeen)) {
        clockT += still; if (playing) turn += still * 3.49 // 33⅓ turns a minute
        still = 0; dirty = true
        steam.forEach((p, i) => {
          const f = (clockT * 0.16 + i / 4) % 1
          p.position.set(0.245 + Math.sin(f * 5 + i * 2) * 0.012 * f, 0.09 + f * 0.13, -0.03); p.scale.setScalar(0.035 + f * 0.06); p.material.opacity = Math.sin(f * Math.PI) * 0.17
        })
        shown += ((playing ? 1 : 0) - shown) * 0.08
        notes.forEach((p, i) => {
          const f = (clockT * 0.13 + i / 4) % 1
          p.position.set(0.03 + (i % 2 ? 0.17 : -0.17) + Math.sin(f * 7 + i) * 0.03, 0.8 + f * 0.36, WALL_Z + 0.06); p.scale.setScalar(0.058); p.material.rotation = Math.sin(f * 6 + i) * 0.25; p.material.opacity = Math.sin(f * Math.PI) * shown
        })
      } else if (still > 0.2) still = 0
    }
    const armGoal = playing ? 1 : 0
    if (Math.abs(armGoal - armAt) > 0.001) { armAt = calm ? armGoal : armAt + (armGoal - armAt) * Math.min(1, dt * 4); if (Math.abs(armGoal - armAt) < 0.002) armAt = armGoal; dirty = true }
    arm.rotation.z = -deg(2 + armAt * 24); disc.rotation.z = -turn
    if (Math.abs(nightGoal - night) > 0.001) { night = calm ? nightGoal : night + (nightGoal - night) * Math.min(1, dt * 3.5); if (Math.abs(nightGoal - night) < 0.003) night = nightGoal; dirty = true }
    for (const id in jump) {
      const f = (now - jump[id]) / 620, g = hops[id]
      g.position.y = f >= 1 ? 0 : Math.abs(Math.sin(f * Math.PI * 2)) * 0.03 * (1 - f) ** 1.3
      if (f >= 1) delete jump[id]
      renderer.shadowMap.needsUpdate = dirty = true
    }
    if (beat !== tick) { if (Math.floor(Date.now() / 60000) !== phoneMinute) { phoneMinute = Math.floor(Date.now() / 60000); dirty = true } tick = beat; if (view.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(clockBall)) dirty = true }
    if (!dirty || document.hidden) return
    dirty = false
    apply()
    if (Math.abs(cur - lit) > 0.004 || (cur !== lit && Math.abs(goal - cur) < 0.001)) { renderer.shadowMap.needsUpdate = true; lit = cur }
    renderer.render(scene, camera)
    const out: Record<string, { x: number; y: number }> = {}
    for (const id in ANCHORS) { v.copy(ANCHORS[id]).project(camera); out[id] = { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H } }
    report(out, cur)
  }

  let shot = 0
  const drawScreen: Studio['setScreen'] = (img, title = '') => {
    const id = ++shot, c = screenCv.getContext('2d')!
    const text = () => {
      c.fillStyle = '#1f3a3d'; c.fillRect(0, 0, 1600, 900)
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 104px ${fonts.body}`; c.fillText(title, 800, 450)
      screenTex.needsUpdate = true; invalidate()
    }
    const welcome = () => {
      const sky = c.createLinearGradient(0, 0, 0, 900); sky.addColorStop(0, '#17363d'); sky.addColorStop(0.5, '#3f7276'); sky.addColorStop(1, '#e9a25c')
      c.fillStyle = sky; c.fillRect(0, 0, 1600, 900)
      ;[[430, 'rgba(255,214,150,.16)'], [350, 'rgba(255,196,120,.24)'], [270, '#f3a552']].forEach(([r, color]) => { c.fillStyle = color as string; c.beginPath(); c.arc(800, 760, r as number, 0, 7); c.fill() })
      ;[['#b7502a', 640, 46, 0.0052, 0.6], ['#7c3322', 715, 38, 0.0068, 2.6], ['#3b1f24', 790, 26, 0.0085, 4.4]].forEach(([color, y, amp, freq, shift]) => {
        c.fillStyle = color as string; c.beginPath(); c.moveTo(0, 900)
        for (let x = 0; x <= 1600; x += 10) c.lineTo(x, (y as number) + Math.sin(x * (freq as number) + (shift as number)) * (amp as number))
        c.lineTo(1600, 900); c.fill()
      })
      c.fillStyle = 'rgba(10,24,28,.38)'; c.fillRect(0, 0, 1600, 42)
      c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `600 24px ${fonts.body}`; c.fillText('Kishan’s portfolio', 28, 22)
      c.textAlign = 'center'; c.font = `600 168px ${fonts.body}`; c.fillText(PROFILE.name.replace(' S.', ''), 800, 250)
      c.font = `600 76px ${fonts.body}`; c.fillStyle = '#ffdfae'; c.fillText(CURRENT_ROLE.title, 800, 392)
      // Dock with the design tools
      c.fillStyle = 'rgba(255,255,255,.26)'; c.beginPath(); c.roundRect(490, 742, 620, 134, 34); c.fill()
      TOOL_KEYS.forEach(([label, bg, ink], i) => {
        c.fillStyle = bg; c.beginPath(); c.roundRect(511 + i * 118, 759, 100, 100, 24); c.fill()
        drawTool(c, label, ink, 561 + i * 118, 812, 52, fonts.body)
      })
      screenTex.needsUpdate = true; invalidate()
    }
    if (!img) return title ? text() : welcome()
    const el = new Image()
    el.onload = () => {
      if (id !== shot || dead) return
      // desktop pictures fill the full width from the top (a tall one runs off the bottom, like a web page);
      // phone pictures fit whole in the middle. Space left over below takes the picture's own background colour
      const phone = el.height > el.width, s = phone ? 900 / el.height : 1600 / el.width, w = Math.round(el.width * s), h = Math.round(el.height * s), x = Math.round((1600 - w) / 2)
      c.imageSmoothingQuality = 'high'
      c.drawImage(el, x, 0, w, h)
      const [r, g, b] = c.getImageData(x + 3, Math.min(h, 900) - 4, 1, 1).data
      c.fillStyle = phone ? '#dfe7e6' : `rgb(${r},${g},${b})`; c.fillRect(0, 0, 1600, 900)
      c.drawImage(el, x, 0, w, h)
      screenTex.needsUpdate = true; invalidate()
    }
    el.onerror = text
    el.src = img.src
  }

  drawScreen(null)
  apply()
  await renderer.compileAsync(scene, camera)
  raf = requestAnimationFrame(loop)
  return {
    setProgress(p) { goal = Math.max(0, Math.min(STOPS.length - 1, p)) },
    setPointer(x, y) { if (!calm) { px = x; py = y } },
    setScreen: drawScreen,
    setPlaying(on) { playing = on },
    setNight(on) { nightGoal = on ? 1 : 0 },
    hop(id) { if (!calm && hops[id] && !(id in jump)) jump[id] = performance.now() },
    resize(w, h, f) {
      W = w; H = h; free = f
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); invalidate()
    },
    onFrame(cb) { report = cb; invalidate() },
    dispose() {
      dead = true
      cancelAnimationFrame(raf)
      scene.traverse(o => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite)) return
        o.geometry.dispose()
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          for (const t of Object.values(m)) if (t instanceof THREE.Texture) t.dispose()
          m.dispose()
        }
      })
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
