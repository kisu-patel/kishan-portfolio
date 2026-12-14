'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { SKINS, useSkin } from '@/hooks/useTheme'

/** Pill that cycles the site skin (Figma → Nebula → Washi). Light/dark is the separate ThemeToggle. */
export default function SkinToggle({ height = 28, style }: { height?: number; style?: React.CSSProperties }) {
  const [skin, , cycle] = useSkin()
  const cur = SKINS.find(s => s.id === skin) ?? SKINS[0]
  const next = SKINS[(SKINS.indexOf(cur) + 1) % SKINS.length]

  return (
    <motion.button
      type="button"
      onClick={cycle}
      aria-label={`Theme: ${cur.label}. Switch to ${next.label}`}
      title={`Theme: ${cur.label} — switch to ${next.label}`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ duration: 0.15 }}
      style={{
        height, flexShrink: 0, borderRadius: height / 2, padding: '0 10px 0 7px',
        display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
        fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: 'inherit',
        color: 'var(--c-c8a96e)', background: 'rgba(var(--rgb-c8a96e), 0.06)',
        border: '1px solid rgba(var(--rgb-c8a96e), 0.25)',
        ...style,
      }}
    >
      {/* both swatches, current one in front */}
      <span aria-hidden style={{ position: 'relative', width: 12 + (SKINS.length - 1) * 6, height: 12, flexShrink: 0 }}>
        {SKINS.map((s, i) => {
          // current swatch in front, the others peek out behind it in cycle order
          const rank = (i - SKINS.indexOf(cur) + SKINS.length) % SKINS.length
          return (
          <motion.span key={s.id}
            animate={{ x: rank * 6, scale: rank === 0 ? 1 : 0.8, opacity: rank === 0 ? 1 : 0.55 }}
            transition={{ duration: 0.25 }}
            style={{ position: 'absolute', left: 0, top: 0, width: 12, height: 12, borderRadius: '50%', background: s.swatch,
              zIndex: SKINS.length - rank, boxShadow: '0 0 0 1.5px var(--c-111111)' }} />
          )
        })}
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={skin} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
          {cur.label}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}
