import type { Metadata } from 'next'
import { Gabarito } from 'next/font/google'
import PlayGame from '@/components/play/PlayGame'
import './play.css'

const gabarito = Gabarito({ subsets: ['latin'], variable: '--font-gabarito', display: 'swap' })

export const metadata: Metadata = {
  title: 'Play — Kishan S. Patel',
  description: 'A playable portfolio. Fix seven UX problems and bring Kishan S. Patel’s world back in colour.',
}

export default function PlayPage() {
  return <div className={gabarito.variable}><PlayGame /></div>
}
