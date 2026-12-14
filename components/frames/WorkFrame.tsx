'use client'

import { motion } from 'framer-motion'
import WorkShowcase from '@/components/WorkShowcase'

/**
 * Canvas Work frame. The body is the SAME <WorkShowcase /> the presentation Work slide
 * renders (project list + problem → solution + light/dark screens), fed by PROJECTS in
 * lib/content.ts — so canvas and presentation always show identical work.
 */
export default function WorkFrame() {
  return (
    <div className="frame-inner" style={{ padding: '32px 40px', gap: 0 }}>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 20 }}
      >
        <div>
          <p className="frame-number">02 / 07</p>
          <h2 className="frame-title" style={{ marginBottom: 0 }}>Selected Work</h2>
        </div>
        <a
          href="https://behance.net/kishanspatel"
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 10, color: 'var(--c-484541)', letterSpacing: '0.08em', textDecoration: 'none', textTransform: 'uppercase', paddingBottom: 2 }}
        >
          Full portfolio on Behance ↗
        </a>
      </motion.div>

      <motion.div
        className="frame-divider"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'left' }}
      />

      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <WorkShowcase />
      </div>
    </div>
  )
}
