'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { t } from '../i18n.ts'
import { Icon, type IconName } from './Icon.tsx'

/** The exam and the assistant are optional. */
export function Nav({ exam, assistant }: { exam: boolean; assistant: boolean }) {
  const path = usePathname()
  const links: [string, string, IconName][] = [['/quiz', t.quiz.title, 'quiz']]
  if (exam) links.push(['/exam', t.exam.short, 'exam'])
  if (assistant) links.push(['/assistant', t.assistant.title, 'chat'])
  return (
    <nav className="nav" aria-label={t.menu}>
      {links.map(([href, name, icon]) => (
        <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}><Icon name={icon} /><span>{name}</span></Link>
      ))}
    </nav>
  )
}
