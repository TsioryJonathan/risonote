import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AskHere } from '../../../../../components/assistant/Bubble.tsx'
import { Blocks } from '../../../../../components/blocks/Blocks.tsx'
import { ContentError } from '../../../../../components/ContentError.tsx'
import { Icon } from '../../../../../components/Icon.tsx'
import { ReadMarker } from '../../../../../components/ReadMarker.tsx'
import { t } from '../../../../../i18n.ts'
import { LessonMark } from '../../../../../components/Status.tsx'
import { requireSession } from '../../../../../lib/guard.ts'
import { lightQuestion } from '../../../../../lib/light.ts'
import { getContent } from '../../../../../lib/notion/content.ts'
import { QUESTIONS } from '../../../../../lib/questions.ts'
import { isAbout } from '../../../../../lib/quiz.ts'

type Props = { params: Promise<{ course: string; lesson: string }> }
export const metadata: Metadata = { title: t.lesson.title }

export default async function LessonPage({ params }: Props) {
  await requireSession()
  const content = await getContent()
  if (!content.ok) return <ContentError reason={content.reason} />
  const { course: slug, lesson: id } = await params
  const course = content.courses.find((c) => c.slug === slug)
  const i = course?.lessons.findIndex((l) => l.id === id) ?? -1
  if (!course || i < 0) notFound()

  const lesson = course.lessons[i]
  const previous = course.lessons[i - 1]
  const next = course.lessons[i + 1]
  const questions = QUESTIONS.filter((q) => q.course === course.code).map(lightQuestion)
  const hasQuestions = questions.some((q) => isAbout(q, lesson))

  const list = course.lessons.map((l) => (
    <Link key={l.id} href={`/courses/${slug}/${l.id}`} aria-current={l === lesson ? 'page' : undefined}><span>{l.title}</span><LessonMark lesson={{ id: l.id, title: l.title }} questions={questions} /></Link>
  ))

  return (
    <>
      <nav className="crumb" aria-label={t.breadcrumb}>
        <Link href={`/courses/${slug}`}><Icon name="back" />{course.title || course.code}</Link>
      </nav>
      <div className="lesson">
        <nav className="toc" aria-label={t.course.lessons}>
          <p>{course.code}</p>
          {list}
        </nav>
        <details className="lesnav" key={lesson.id}><summary>{t.course.lessonsOf(course.code)}</summary><nav aria-label={t.course.lessons}>{list}</nav></details>
        <article>
          <h1>{lesson.title}</h1>
          <p className="soft">{t.lesson.position(i + 1, course.lessons.length)}</p>
          <div className="note"><Blocks blocks={lesson.blocks} pageUrl={lesson.url} /></div>
          <ReadMarker lessonId={lesson.id} />
          {hasQuestions && <div className="acts"><Link className="btn" href={`/quiz?course=${slug}&lesson=${lesson.id}`}><Icon name="quiz" />{t.lesson.test}</Link></div>}
          <AskHere key={lesson.id} place={{ course: course.code, lesson: { id: lesson.id, title: lesson.title } }} />
          <div className="pn">
            {previous && <Link href={`/courses/${slug}/${previous.id}`}><Icon name="back" /><span>{t.lesson.previous(previous.title)}</span></Link>}
            {next ? <Link href={`/courses/${slug}/${next.id}`}><span>{t.lesson.next(next.title)}</span><Icon name="next" /></Link> : <Link href={`/courses/${slug}`}><span>{t.lesson.back}</span><Icon name="next" /></Link>}
          </div>
        </article>
      </div>
    </>
  )
}
