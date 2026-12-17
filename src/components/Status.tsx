'use client'

import { t } from '../i18n.ts'
import type { LightLesson, LightQuestion } from '../lib/light.ts'
import { isAbout } from '../lib/quiz.ts'
import { useProgress } from './ProgressProvider.tsx'

/** « To review » wins over « Learned », which needs every question right. */
export function LessonStatus({ lesson, questions }: { lesson: LightLesson; questions: LightQuestion[] }) {
  const { get } = useProgress()
  const results = questions.filter((q) => isAbout(q, lesson)).map((q) => get(`q:${q.id}`))
  const right = results.filter((r) => r === 'ok').length
  if (results.includes('ko')) return <span className="tag ko">{t.status.review}</span>
  if (right > 0 && right === results.length) return <span className="tag ok">{t.status.learned}</span>
  if (right > 0) return <span className="tag">{t.status.partly(right, results.length)}</span>
  return <span className="tag">{get(`l:${lesson.id}`) ? t.status.read : t.status.unread}</span>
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
