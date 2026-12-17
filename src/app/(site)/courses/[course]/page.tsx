import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AskHere } from '../../../../components/assistant/Bubble.tsx'
import { ContentError } from '../../../../components/ContentError.tsx'
import { Icon } from '../../../../components/Icon.tsx'
import { CourseBar, LessonStatus } from '../../../../components/Status.tsx'
import { t } from '../../../../i18n.ts'
import { EXAMS } from '../../../../lib/exams.ts'
import { requireSession } from '../../../../lib/guard.ts'
import { lightQuestion } from '../../../../lib/light.ts'
import { getContent } from '../../../../lib/notion/content.ts'
import { QUESTIONS } from '../../../../lib/questions.ts'

type Props = { params: Promise<{ course: string }> }
export const metadata: Metadata = { title: t.course.title }

export default async function CoursePage({ params }: Props) {
  await requireSession()
  const content = await getContent()
  if (!content.ok) return <ContentError reason={content.reason} />
  const { course: slug } = await params
  const course = content.courses.find((c) => c.slug === slug)
  if (!course) notFound()
  const questions = QUESTIONS.filter((q) => q.course === course.code).map(lightQuestion)

  return (
    <>
      <nav className="crumb" aria-label={t.breadcrumb}><Link href="/"><Icon name="back" />{t.home}</Link></nav>
      <h1>{course.title || course.code}</h1>
      <div style={{ maxWidth: 360 }}><CourseBar code={course.code} questions={questions} /></div>
      <div className="acts">
        {questions.length > 0 && <Link className="btn" href={`/quiz?course=${slug}`}><Icon name="quiz" />{t.course.quiz}</Link>}
        {EXAMS.some((e) => e.course === course.code) && <Link className="btn alt" href="/exam"><Icon name="exam" />{t.exam.title}</Link>}
      </div>
      <h2>{t.course.lessons}</h2>
      {course.lessons.length === 0 && <p>{t.course.empty}</p>}
      {course.lessons.map((lesson) => (
        <Link key={lesson.id} className="les" href={`/courses/${slug}/${lesson.id}`}>
          <b>{lesson.title}</b><LessonStatus lesson={{ id: lesson.id, title: lesson.title }} questions={questions} />
        </Link>
      ))}
      <AskHere key={course.id} place={{ course: course.code, lesson: null }} />
    </>
  )
}
