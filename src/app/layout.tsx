import type { Metadata, Viewport } from 'next'
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from 'next/font/google'
import type { ReactNode } from 'react'
import 'katex/dist/katex.min.css'
import { locale, t } from '../i18n.ts'
import './globals.css'

const title = Bricolage_Grotesque({ subsets: ['latin', 'latin-ext'], variable: '--font-title' })
const text = Atkinson_Hyperlegible_Next({ subsets: ['latin', 'latin-ext'], variable: '--font-text' })
const code = Atkinson_Hyperlegible_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-code' })

export const metadata: Metadata = {
  title: { default: t.siteName, template: `%s · ${t.siteName}` },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, colorScheme: 'light dark' }

/** Runs before the first paint, so the page never flashes in the wrong theme. */
const applyTheme = `try{document.documentElement.dataset.theme=localStorage.getItem('rn-theme')==='dark'?'dark':'light'}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={locale} data-theme="light" className={`${title.variable} ${text.variable} ${code.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: applyTheme }} />
        {children}
      </body>
    </html>
  )
}
