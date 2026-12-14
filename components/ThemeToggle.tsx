'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '@/hooks/useTheme'

/** Sun / moon button that flips the whole site between the dark and light palettes. */
export default function ThemeToggle({ size = 30, style }: { size?: number; style?: React.CSSProperties }) {
  const [theme, , toggle] = useTheme()
  const next = theme === 'light' ? 'dark' : 'light'

  return (
    <motion.button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      transition={{ duration: 0.15 }}
      style={{
        width: size, height: size, flexShrink: 0, borderRadius: '50%', padding: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
        color: 'var(--c-c8a96e)', background: 'rgba(var(--rgb-c8a96e), 0.06)',
        border: '1px solid rgba(var(--rgb-c8a96e), 0.25)',
        ...style,
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.svg
          key={theme}
          width={size * 0.47} height={size * 0.47} viewBox="0 0 16 16" fill="none"
          initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 60, scale: 0.6 }}
          transition={{ duration: 0.22 }}
          aria-hidden="true"
        >
          {theme === 'light' ? (
            // moon — click for dark
            <path d="M13.5 9.6A6 6 0 1 1 6.4 2.5a4.7 4.7 0 0 0 7.1 7.1Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          ) : (
            // sun — click for light
            <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <circle cx="8" cy="8" r="3" />
              <path d="M8 1.5v1.4M8 13.1v1.4M1.5 8h1.4M13.1 8h1.4M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
            </g>
          )}
        </motion.svg>
      </AnimatePresence>
    </motion.button>
  )
}
