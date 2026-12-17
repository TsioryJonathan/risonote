'use client'

import Link from 'next/link'
import { useEffect, useReducer, useRef, useState } from 'react'
import { t } from '../../i18n.ts'
import { buildQuiz, type Count, type Question } from '../../lib/quiz.ts'
import { quizReducer, startRun, type RunState } from '../../lib/quiz-run.ts'
import { ExplainButton } from '../assistant/ExplainButton.tsx'
import { Icon } from '../Icon.tsx'
import { useProgress } from '../ProgressProvider.tsx'

type Props = { questions: Question[]; links: Record<string, string>; course: string | null; lesson: { id: string; title: string } | null; review: boolean; assistant: boolean }
type Start = (run: RunState, links?: Record<string, string>) => void

export function QuizScreen({ links, ...setup }: Props) {
  const { ready, get } = useProgress()
  const [started, setStarted] = useState<{ run: RunState; links: Record<string, string> } | null>(null)
  if (started) return <Run first={started.run} links={started.links} assistant={setup.assistant} onQuit={() => setStarted(null)} />
  if (!ready) return <div className="quiz"><h1>{t.quiz.title}</h1><p className="soft">{t.quiz.loading}</p></div>
  const missed = setup.questions.filter((q) => get(`q:${q.id}`) === 'ko').map((q) => q.id)
  return <Setup {...setup} missed={missed} onStart={(run, extra) => setStarted({ run, links: { ...links, ...extra } })} />
}

function Setup({ questions, missed, course, lesson, review, assistant, onStart }: Omit<Props, 'links'> & { missed: string[]; onStart: Start }) {
  const codes = [...new Set(questions.map((q) => q.course))]
  const [scope, setScope] = useState<string>(review ? 'review' : (course && codes.includes(course) ? course : 'all'))
  const [count, setCount] = useState<Count>(10)
  const pool = scope === 'review'
    ? { onlyIds: missed }
    : scope === 'all' ? {} : { course: scope }
  const size = buildQuiz(questions, { ...pool, count: 'all' }).length
  const counts = ([10, 20] as Count[]).filter((c) => Number(c) < size).concat('all')
  const chosen = counts.includes(count) ? count : 'all'

  return (
    <div className="quiz">
      <h1>{lesson ? t.quiz.titleFor(lesson.title) : t.quiz.title}</h1>
      <form className="setup" onSubmit={(e) => { e.preventDefault(); onStart(startRun(buildQuiz(questions, { ...pool, count: chosen }))) }}>
        {!lesson && (
          <fieldset>
            <legend>{t.quiz.scope}</legend>
            <div className="sw">
              {[['all', t.quiz.all], ...codes.map((c) => [c, c]), ['review', t.quiz.review(missed.length)]].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={scope === id} onClick={() => setScope(id)}>{label}</button>
              ))}
            </div>
          </fieldset>
        )}
        {size > 0 ? (
          <>
            <fieldset>
              <legend>{t.quiz.howMany}</legend>
              <div className="sw">
                {counts.map((c) => (
                  <button key={c} type="button" aria-pressed={chosen === c} onClick={() => setCount(c)}>{c === 'all' ? t.quiz.every(size) : c}</button>
                ))}
              </div>
            </fieldset>
            <div><button className="btn">{t.quiz.start}<Icon name="next" /></button></div>
          </>
        ) : <p>{scope === 'review' ? t.quiz.nothingToReview : t.quiz.empty}</p>}
      </form>
      {assistant && scope !== 'review' && <WriteQuestions course={lesson ? course : scope === 'all' ? null : scope} lessonId={lesson?.id ?? null} onStart={onStart} />}
    </div>
  )
}

function WriteQuestions({ course, lessonId, onStart }: { course: string | null; lessonId: string | null; onStart: Start }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const call = useRef<AbortController>(undefined)
  useEffect(() => () => call.current?.abort(), [])

  async function write() {
    const controller = new AbortController()
    call.current = controller
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/assistant/questions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ ...(course ? { course } : {}), ...(lessonId ? { lessonId } : {}) }),
      })
      if (response.status === 401) return location.assign('/login')
      const body = (await response.json()) as { questions?: Question[]; links?: Record<string, string>; error?: string }
      if (!body.questions) throw new Error(body.error)
      onStart(startRun(buildQuiz(body.questions, { count: 'all' })), body.links)
    } catch (e) {
      if (controller.signal.aborted) return
      setError(e instanceof Error && !(e instanceof TypeError) && e.message ? e.message : t.assistant.errors.down)
      setBusy(false)
    }
  }

  return (
    <section className="ai">
      <h2>{t.assistant.newTitle}</h2>
      <p>{t.assistant.newIntro}</p>
      <div className="acts"><button type="button" className="btn alt" disabled={busy} onClick={write}><Icon name="pencil" />{busy ? t.assistant.newBusy : t.assistant.newButton}</button></div>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

function Run({ first, links, assistant, onQuit }: { first: RunState; links: Record<string, string>; assistant: boolean; onQuit(): void }) {
  const { set } = useProgress()
  const [run, dispatch] = useReducer(quizReducer, first)
  const heading = useRef<HTMLHeadingElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const { items, i, picked, missed, done } = run
  const item = items[i]

  function answer(index: number) {
    if (picked !== null || !item?.options[index]) return
    dispatch({ type: 'answer', index })
    if (!item.question.ai) set(`q:${item.question.id}`, item.options[index].correct ? 'ok' : 'ko')
  }

  useEffect(() => {
    if (done || picked !== null) return
    const key = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || (event.target as HTMLElement).tagName === 'INPUT') return
      // The key position also works on keyboards where digits need Shift, such as AZERTY.
      const digit = /^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1] ?? /^[1-4]$/.exec(event.key)?.[0]
      if (digit && !event.repeat) answer(Number(digit) - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  useEffect(() => {
    if (picked !== null) next.current?.focus()
  }, [picked])

  useEffect(() => {
    scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [i, done, items])

  if (done) {
    const wrong = items.filter((x) => missed.includes(x.question.id))
    return (
      <div className="quiz">
        <h1 ref={heading} tabIndex={-1}>{t.quiz.score(items.length - wrong.length, items.length)}</h1>
        <p className="soft">{items[0]?.question.ai ? t.assistant.aiResult : wrong.length ? t.quiz.someWrong : t.quiz.allRight}</p>
        {wrong.map(({ question }) => (
          <details key={question.id} className="miss">
            <summary>{question.text}</summary>
            <p><strong>{question.answer}</strong></p>
            <p>{question.why}</p>
            {links[question.id] && <Link className="link" href={links[question.id]}>{t.quiz.rereadLesson}</Link>}
          </details>
        ))}
        <div className="acts">
          {wrong.length > 0 && <button className="btn" onClick={() => dispatch({ type: 'redo' })}><Icon name="redo" />{t.quiz.redo}</button>}
          <button className="btn alt" onClick={onQuit}>{t.quiz.another}</button>
          <Link className="btn alt" href="/">{t.backHome}</Link>
        </div>
      </div>
    )
  }

  const { question, options } = item
  const right = picked !== null && options[picked].correct
  return (
    <div className="quiz">
      <div className="qtop">
        <span>{t.quiz.position(i + 1, items.length)} <span className="soft">· {question.course}</span></span>
        <button type="button" className="link" onClick={onQuit}><Icon name="close" />{t.quiz.quit}</button>
      </div>
      <div className="bar" aria-hidden="true"><i style={{ width: `${((i + (picked === null ? 0 : 1)) / items.length) * 100}%` }} /></div>
      {question.ai && <p className="tag ko aitag">{t.assistant.aiQuestion}</p>}
      <h1 ref={heading} tabIndex={-1}>{question.text}</h1>
      {question.code && <div className="code"><div className="source" tabIndex={0} role="region" aria-label={t.quiz.code}><pre>{question.code}</pre></div></div>}
      {options.map((option, k) => {
        const state = picked === null ? '' : option.correct ? ' ok' : k === picked ? ' ko' : ''
        return (
          <button key={option.text} type="button" className={`opt${state}`} disabled={picked !== null} onClick={() => answer(k)}>
            <kbd>{k + 1}</kbd><span>{option.text}</span>
            {state === ' ok' && <em><Icon name="check" />{t.quiz.rightAnswer}</em>}
            {state === ' ko' && <em><Icon name="close" />{t.quiz.yourAnswer}</em>}
          </button>
        )
      })}
      <div>
        {picked === null ? <p className="soft small hint">{t.quiz.hint}</p> : (
          <>
            <p className="why" role="status"><strong>{right ? t.quiz.right : t.quiz.wrong}</strong> {question.why}</p>
            <div className="acts">
              <button ref={next} className="btn" onKeyDown={(e) => e.repeat && e.preventDefault()} onClick={() => dispatch({ type: 'next' })}>{i + 1 < items.length ? t.quiz.next : t.quiz.result}<Icon name="next" /></button>
              {links[question.id] && <a className="btn alt" href={links[question.id]} target="_blank" rel="noreferrer"><Icon name="book" />{t.quiz.seeLesson}</a>}
            </div>
            {assistant && !right && !question.ai && <ExplainButton key={question.id} label={t.assistant.explain} request={{ mode: 'explain', questionId: question.id, picked: options[picked].text }} />}
          </>
        )}
      </div>
    </div>
  )
}
