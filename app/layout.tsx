import type { Metadata } from 'next'
import { Antonio, Inter, Archivo, JetBrains_Mono, Shippori_Mincho, Zen_Kaku_Gothic_New, Newsreader, Figtree, Kalam } from 'next/font/google'
import './globals.css'
import './theme.css'
import GlobalCursor from '@/components/GlobalCursor'
import { THEME_BOOT_SCRIPT } from '@/hooks/useTheme'
import { asset } from '@/lib/site'

const antonio = Antonio({
  subsets: ['latin'],
  variable: '--font-antonio',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

// Nebula skin type — skin retired, so not preloaded (see theme.css → html[data-skin='nebula'])
const archivo = Archivo({
  subsets: ['latin'],
  variable: '--font-archivo',
  display: 'swap',
  preload: false,
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
  preload: false,
})

// Washi skin type — skin retired, so not preloaded (see theme.css → html[data-skin='washi'])
const mincho = Shippori_Mincho({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  variable: '--font-mincho',
  display: 'swap',
  preload: false,
})

const kaku = Zen_Kaku_Gothic_New({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-kaku',
  display: 'swap',
  preload: false,
})

const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-newsreader',
  display: 'swap',
  preload: false,
})

// 3D desk theme type (components/studio): loaded only when that theme is used
const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree', display: 'swap', preload: false })
const kalam = Kalam({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-kalam', display: 'swap', preload: false })

export const metadata: Metadata = {
  metadataBase: new URL('https://kishanspatel.com'),
  title: 'Kishan S. Patel — UI / UX Designer',
  description: 'Product designer at Motadata crafting enterprise UX for ObserveOps — 4 years, 20+ modules. Based in Ahmedabad, India.',
  keywords: ['UI UX Designer', 'Product Designer', 'Figma', 'Enterprise UX', 'Dashboard Design', 'ObserveOps', 'Motadata', 'Ahmedabad'],
  authors: [{ name: 'Kishan S. Patel' }],
  icons: {
    icon: asset('/favicon.svg'),
    apple: asset('/favicon.svg'),
  },
  openGraph: {
    title: 'Kishan S. Patel — UI / UX Designer',
    description: 'Product designer at Motadata. 4 years crafting enterprise UX for ObserveOps — 20+ modules, full design system ownership.',
    type: 'website',
    locale: 'en_US',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Kishan S. Patel — UI/UX Designer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kishan S. Patel — UI / UX Designer',
    description: 'Product designer at Motadata. Enterprise UX for ObserveOps.',
    images: ['/opengraph-image'],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${antonio.variable} ${inter.variable} ${archivo.variable} ${jetbrains.variable} ${mincho.variable} ${kaku.variable} ${newsreader.variable} ${figtree.variable} ${kalam.variable}`} data-theme="dark" data-skin="figma" suppressHydrationWarning>
      <head>
        {/* Apply the saved / OS theme before first paint — no dark→light flash */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        {children}
        <GlobalCursor />
      </body>
    </html>
  )
}
