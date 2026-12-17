import Link from 'next/link'
import type { ReactNode } from 'react'
import { BubbleProvider } from '../../components/assistant/Bubble.tsx'
import { Freshen } from '../../components/Freshen.tsx'
import { Logo } from '../../components/Logo.tsx'
import { Nav } from '../../components/Nav.tsx'
import { Grain } from '../../components/Plate.tsx'
import { ProgressProvider } from '../../components/ProgressProvider.tsx'
import { Search } from '../../components/Search.tsx'
import { ThemeToggle } from '../../components/ThemeToggle.tsx'
import { t } from '../../i18n.ts'
import { hasAssistant } from '../../lib/assistant/provider.ts'
import { EXAMS } from '../../lib/exams.ts'
import { requireSession } from '../../lib/guard.ts'
import { lightCourse } from '../../lib/light.ts'
import { getContent } from '../../lib/notion/content.ts'

export default async function SiteLayout({ children }: { children: ReactNode }) {
  await requireSession()
  const content = await getContent()
  return (
    <ProgressProvider>
      <a className="skip" href="#content">{t.skip}</a>
      <Grain />
      <Freshen stale={content.ok && content.stale} />
      <header>
        <div className="wrap">
          <Link className="name" href="/"><Logo />{t.siteName}</Link>
          <Nav exam={EXAMS.length > 0} assistant={hasAssistant()} />
          <Search />
          <ThemeToggle />
        </div>
      </header>
      <BubbleProvider enabled={hasAssistant()} courses={content.ok ? content.courses.map(lightCourse) : []}>
        <main className="wrap" id="content">{children}</main>
      </BubbleProvider>
    </ProgressProvider>
  )
}
