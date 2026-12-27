'use client'

import { useSkin } from '@/hooks/useTheme'

/** Plainly labelled button that switches between the classic theme (default) and the 3D desk. */
export default function ThemeSwitch({ className, short = false }: { className: string; short?: boolean }) {
  const [skin, setSkin] = useSkin()
  const to3d = skin !== 'studio'
  return (
    <button type="button" className={className} onClick={() => setSkin(to3d ? 'studio' : 'figma')}
      aria-label={to3d ? 'Switch to the 3D desk theme' : 'Switch to the classic theme'}>
      {to3d ? (short ? '3D' : '3D theme') : 'Classic theme'}
    </button>
  )
}
