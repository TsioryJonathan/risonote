import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Assistant } from '../../../components/assistant/Assistant.tsx'
import { ContentError } from '../../../components/ContentError.tsx'
import { t } from '../../../i18n.ts'
import { hasAssistant } from '../../../lib/assistant/provider.ts'
import { requireSession } from '../../../lib/guard.ts'
import { getContent } from '../../../lib/notion/content.ts'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
export const metadata: Metadata = { title: t.assistant.title }

export default async function AssistantPage({ searchParams }: Props) {
  await requireSession()
  if (!hasAssistant()) notFound()
  const content = await getContent()
  if (!content.ok) return <ContentError reason={content.reason} />
  const { course: slug, lesson: lessonId, mode } = await searchParams
  const course = content.courses.find((c) => c.slug === slug)
  const lesson = course?.lessons.find((l) => l.id === lessonId)
  return (
    <div className="assistant">
      <h1>{t.assistant.title}</h1>
      <Assistant
        key={`${course?.code}-${lesson?.id}-${mode}`}
        courses={content.courses.map((c) => c.code)}
        place={{ course: course?.code ?? null, lesson: lesson ? { id: lesson.id, title: lesson.title } : null }}
        demand={{ id: 1, mode: mode === 'oral' ? 'oral' : 'chat' }}
      />
    </div>
  )
}
