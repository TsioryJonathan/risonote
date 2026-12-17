'use client'

import Link from 'next/link'
import { t } from '../i18n.ts'
import type { LightCourse, LightQuestion } from '../lib/light.ts'
import { resumeLesson } from '../lib/resume.ts'
import { Plate } from './Plate.tsx'
import { useProgress } from './ProgressProvider.tsx'
import { CourseBar } from './Status.tsx'

export function HomeView({ courses, questions, exam }: { courses: LightCourse[]; questions: LightQuestion[]; exam: boolean }) {
  const { ready, get } = useProgress()
  const resume = resumeLesson(courses, get('last'))
  const missed = questions.filter((q) => get(`q:${q.id}`) === 'ko')
  const topics = [...new Set(missed.map((q) => `${q.course} · ${q.topic}`))]
    .map((name) => ({ name, count: missed.filter((q) => `${q.course} · ${q.topic}` === name).length }))

  return (
    <>
      {resume && (
        <section className={ready ? 'resume' : 'resume waiting'} aria-busy={!ready}>
          <div>
            <h1>{resume.resumed ? t.homePage.resume : t.homePage.start}{resume.lesson.title}</h1>
            <p className="soft">{[resume.course.code, resume.course.title].filter(Boolean).join(' · ')}</p>
            <div className="acts">
              <Link className="btn" href={`/courses/${resume.course.slug}/${resume.lesson.id}`}>{resume.resumed ? t.homePage.resumeLesson : t.homePage.openLesson}</Link>
              <Link className="btn alt" href="/quiz">{t.homePage.quiz}</Link>
              {exam && <Link className="btn alt" href="/exam">{t.exam.title}</Link>}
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
              <Link className="btn" href={`/courses/${course.slug}`} aria-label={`${t.homePage.read} ${course.code}`}>{t.homePage.read}</Link>
              {questions.some((q) => q.course === course.code) && (
                <Link className="btn alt" href={`/quiz?course=${course.slug}`} aria-label={`Quiz ${course.code}`}>Quiz</Link>
              )}
            </div>
          </section>
        ))}
      </div>

      {missed.length > 0 && (
        <>
          <h2>{t.homePage.toReview}</h2>
          {topics.map(({ name, count }) => (
            <Link key={name} className="les" href="/quiz?review=1"><b>{name}</b><span className="tag ko">{t.homePage.questions(count)}</span></Link>
          ))}
          <div className="acts"><Link className="btn" href="/quiz?review=1">{t.homePage.redo}</Link></div>
        </>
      )}
    </>
  )
}
