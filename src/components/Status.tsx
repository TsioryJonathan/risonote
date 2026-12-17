'use client'

import { t } from '../i18n.ts'
import type { LightLesson, LightQuestion } from '../lib/light.ts'
import { isAbout } from '../lib/quiz.ts'
import { Icon, type IconName } from './Icon.tsx'
import { useProgress } from './ProgressProvider.tsx'

type Props = { lesson: LightLesson; questions: LightQuestion[] }
type State = { icon: IconName; text: string; look: string }

/** « To review » wins over « Learned », which needs every question right. */
function useStatus({ lesson, questions }: Props): State {
  const { get } = useProgress()
  const results = questions.filter((q) => isAbout(q, lesson)).map((q) => get(`q:${q.id}`))
  const right = results.filter((r) => r === 'ok').length
  if (results.includes('ko')) return { icon: 'redo', text: t.status.review, look: 'tag ko' }
  if (right > 0 && right === results.length) return { icon: 'done', text: t.status.learned, look: 'tag ok' }
  if (right > 0) return { icon: 'check', text: t.status.partly(right, results.length), look: 'tag' }
  return get(`l:${lesson.id}`) ? { icon: 'check', text: t.status.read, look: 'tag' } : { icon: 'todo', text: t.status.unread, look: 'tag new' }
}

export function LessonStatus(props: Props) {
  const { icon, text, look } = useStatus(props)
  return <span className={look}><Icon name={icon} />{text}</span>
}

/** The same status as an icon only, for the narrow list next to a lesson. */
export function LessonMark(props: Props) {
  const { icon, text, look } = useStatus(props)
  return <span className={`${look} mark`} title={text}><Icon name={icon} /><span className="sr">{text}</span></span>
}

export function CourseBar({ code, questions }: { code: string; questions: LightQuestion[] }) {
  const { ready, get } = useProgress()
  const mine = questions.filter((q) => q.course === code)
  if (!mine.length) return <p className="small">{t.status.noQuiz}</p>
  const right = mine.filter((q) => get(`q:${q.id}`) === 'ok').length
  return (
    <div className={ready ? 'pg' : 'pg waiting'}>
      <div className="bar"><i style={{ width: `${(right / mine.length) * 100}%` }} /></div>
      <span className="small">{t.status.progress(right, mine.length)}</span>
    </div>
  )
}
