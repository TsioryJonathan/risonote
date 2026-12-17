'use client'

import Link from 'next/link'
import { t } from '../i18n.ts'
import type { LightCourse, LightQuestion } from '../lib/light.ts'
import { resumeLesson } from '../lib/resume.ts'
import { Icon } from './Icon.tsx'
import { Plate } from './Plate.tsx'
import { useProgress } from './ProgressProvider.tsx'
import { CourseBar } from './Status.tsx'

export function HomeView({ courses, questions }: { courses: LightCourse[]; questions: LightQuestion[] }) {
  const { ready, get } = useProgress()
  const resume = resumeLesson(courses, get('last'))
  const missed = questions.filter((q) => get(`q:${q.id}`) === 'ko')
  const toReview = [...new Set(missed.map((q) => q.course))].map((code) => {
    const mine = missed.filter((q) => q.course === code)
    return { code, count: mine.length, topics: [...new Set(mine.map((q) => q.topic))] }
  })

  return (
    <>
      {resume && (
        <section className={ready ? 'resume' : 'resume waiting'} aria-busy={!ready}>
          <div>
            <h1>{resume.resumed ? t.homePage.resume : t.homePage.start}{resume.lesson.title}</h1>
            <p className="soft">{[resume.course.code, resume.course.title].filter(Boolean).join(' · ')}</p>
            <div className="acts">
              <Link className="btn" href={`/courses/${resume.course.slug}/${resume.lesson.id}`}>{resume.resumed ? t.homePage.resumeLesson : t.homePage.openLesson}<Icon name="next" /></Link>
              <Link className="btn alt" href="/quiz"><Icon name="quiz" />{t.homePage.quiz}</Link>
            </div>
          </div>
          <Plate index={courses.indexOf(resume.course)} />
        </section>
      )}
      {courses.length === 0 && <p>{t.homePage.noCourses}</p>}

      <h2>{t.homePage.courses}</h2>
      <div className="posters">
        {courses.map((course, i) => (
          <section key={course.slug} className={`poster p${i % 3}`}>
            <Plate index={i} />
            <h3><Link href={`/courses/${course.slug}`}>{course.code}</Link></h3>
            <p>{course.title}</p>
            <CourseBar code={course.code} questions={questions} />
            <div className="acts">
              <Link className="btn" href={`/courses/${course.slug}`} aria-label={`${t.homePage.read} ${course.code}`}><Icon name="book" />{t.homePage.read}</Link>
              {questions.some((q) => q.course === course.code) && (
                <Link className="btn alt" href={`/quiz?course=${course.slug}`} aria-label={`Quiz ${course.code}`}><Icon name="quiz" />Quiz</Link>
              )}
            </div>
          </section>
        ))}
      </div>

      {missed.length > 0 && (
        <>
          <div className="htop">
            <h2>{t.homePage.toReview}</h2>
            <Link className="btn" href="/quiz?review=1"><Icon name="redo" />{t.homePage.redo(missed.length)}</Link>
          </div>
          {toReview.map(({ code, count, topics }) => (
            <div key={code} className="les still">
              <b>{code}</b><span className="topics">{topics.join(', ')}</span><span className="tag">{t.homePage.questions(count)}</span>
            </div>
          ))}
        </>
      )}
    </>
  )
}
