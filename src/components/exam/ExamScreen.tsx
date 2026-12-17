'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { locale, t } from '../../i18n.ts'
import { draw, gradeSelf, MAX_ANSWER, scoreOn20, type Drawn, type Grading, type Part, type Plan, type PublicItem } from '../../lib/exam.ts'
import { ExplainButton } from '../assistant/ExplainButton.tsx'
import { Icon } from '../Icon.tsx'
import { useProgress } from '../ProgressProvider.tsx'

type ViewItem = Omit<PublicItem, 'code'> & { code: { label: string; html: string }[] }
export type ExamView = {
  id: string; course: string; title: string; minutes: number; parts: Part[]; plan: Plan
  items: ViewItem[]; lessons: Record<string, { href: string; title: string }>
}
type Choice = { score: number; correct: number[]; why: string }
type Open = { model: string; criteria?: string[]; grading?: Grading; error?: string }
type Attempt = {
  exam: string; drawn: Drawn[]; end: number; picks: Record<string, number[]>; texts: Record<string, string>
  handedIn: boolean; choices?: Record<string, Choice>; opens: Record<string, Open>
}

const KEY = 'rn-exam'

function restore(exams: ExamView[]): Attempt | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '') as Attempt
    const exam = exams.find((e) => e.id === saved.exam)
    // A question removed since then makes the attempt unusable.
    return exam && saved.drawn.every((d) => exam.items.some((i) => i.id === d.id)) ? saved : null
  } catch {
    return null
  }
}

const number = (value: number) => value.toLocaleString(locale, { maximumFractionDigits: 1 })
const on20 = (mark: number) => `${number(mark)} / 20`

export function ExamScreen({ exams, assistant }: { exams: ExamView[]; assistant: boolean }) {
  const [ready, setReady] = useState(false)
  const [attempt, setAttempt] = useState<Attempt | null>(null)

  useEffect(() => {
    setAttempt(restore(exams))
    setReady(true)
  }, [exams])

  const update = useCallback((change: (a: Attempt) => Attempt) => setAttempt((a) => (a ? change(a) : a)), [])

  useEffect(() => {
    if (!ready) return
    try {
      if (attempt) localStorage.setItem(KEY, JSON.stringify(attempt))
      else localStorage.removeItem(KEY)
    } catch {
      // Blocked storage: the exam goes on, but would not survive a reload.
    }
  }, [ready, attempt])

  if (!ready) return <div className="quiz"><h1>{t.exam.title}</h1></div>
  const exam = exams.find((e) => e.id === attempt?.exam)
  if (!attempt || !exam) {
    return <Setup exams={exams} assistant={assistant} onStart={(e) => setAttempt({
      exam: e.id, drawn: draw(e.items.map((i) => ({ ...i, code: [] })), e.plan), end: Date.now() + e.minutes * 60_000,
      picks: {}, texts: {}, handedIn: false, opens: {},
    })} />
  }
  return attempt.handedIn
    ? <Report exam={exam} assistant={assistant} attempt={attempt} update={update} onNew={() => setAttempt(null)} />
    : <Sitting exam={exam} attempt={attempt} update={update} />
}

function Setup({ exams, assistant, onStart }: { exams: ExamView[]; assistant: boolean; onStart(exam: ExamView): void }) {
  const { get } = useProgress()
  return (
    <div className="quiz">
      <h1>{t.exam.title}</h1>
      <p>{t.exam.intro}</p>
      {exams.map((exam) => {
        const total = exam.plan.reduce((sum, p) => sum + p.count, 0)
        const last = get(`e:${exam.id}`)
        return (
          <section key={exam.id} className="examcard">
            <h2>{exam.course}: {exam.title}</h2>
            <ul>
              {exam.parts.map((part) => {
                const count = exam.plan.find((p) => p.part === part.part)?.count ?? 0
                return <li key={part.part}><b>{part.title}</b><span>{t.exam.part(count, part.points)}</span></li>
              })}
            </ul>
            <p>{t.exam.length(total, exam.minutes)} {last && <strong>{t.exam.last(on20(Number(last)))}</strong>}</p>
            <div className="acts"><button type="button" className="btn" onClick={() => onStart(exam)}>{t.exam.start}<Icon name="next" /></button></div>
          </section>
        )
      })}
      <p className="soft small">{assistant ? t.exam.sent : t.exam.self} {t.exam.leave}</p>
    </div>
  )
}

type Running = { exam: ExamView; attempt: Attempt; update(change: (a: Attempt) => Attempt): void }

const isDone = (attempt: Attempt, id: string) => (attempt.picks[id]?.length ?? 0) > 0 || Boolean(attempt.texts[id]?.trim())

function Sitting({ exam, attempt, update }: Running) {
  const [at, setAt] = useState(0)
  const [left, setLeft] = useState(() => attempt.end - Date.now())
  const [asking, setAsking] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const { drawn } = attempt
  const { id, part: letter, order } = drawn[at]
  const item = exam.items.find((i) => i.id === id)!
  const part = exam.parts.find((p) => p.part === letter)!
  const missing = drawn.filter((d) => !isDone(attempt, d.id)).length
  const seconds = Math.max(0, Math.ceil(left / 1000))

  const handIn = useCallback(() => update((a) => ({ ...a, handedIn: true })), [update])

  useEffect(() => {
    const tick = () => {
      const rest = attempt.end - Date.now()
      setLeft(rest)
      if (rest <= 0) handIn()
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [attempt.end, handIn])

  function go(next: number) {
    setAt(next)
    setAsking(false)
    scrollTo(0, 0)
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }

  function pick(option: number) {
    update((a) => {
      const now = a.picks[id] ?? []
      const next = !item.several ? [option] : now.includes(option) ? now.filter((o) => o !== option) : [...now, option]
      return { ...a, picks: { ...a.picks, [id]: next } }
    })
  }

  return (
    <div className="exam">
      <div className="exambar">
        <span className={seconds < 300 ? 'clock late' : 'clock'} role="timer" aria-label={t.exam.left}>
          <Icon name="clock" />          {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
        </span>
        <nav aria-label={t.exam.questions}>
          {drawn.map((d, i) => (
            <button key={d.id} type="button" className={isDone(attempt, d.id) ? 'done' : undefined} aria-current={i === at ? 'step' : undefined}
              aria-label={t.exam.question(i + 1, isDone(attempt, d.id))} onClick={() => go(i)}>{i + 1}</button>
          ))}
        </nav>
        <button type="button" className="btn alt" onClick={() => setAsking(true)}><Icon name="check" />{t.exam.handIn}</button>
      </div>

      {asking && (
        <div className="handin" role="alertdialog" aria-label={t.exam.handInTitle}>
          <p>{missing ? t.exam.missing(missing) : t.exam.allDone}</p>
          <div className="acts">
            <button type="button" className="btn" autoFocus onClick={handIn}>{t.exam.handInTitle}</button>
            <button type="button" className="btn alt" onClick={() => setAsking(false)}>{t.exam.keepGoing}</button>
          </div>
        </div>
      )}

      <p className="soft">{part.title} · {t.exam.points(part.points)}{item.several && <strong> · {t.exam.several}</strong>}</p>
      <h1 ref={heading} tabIndex={-1}>{item.text}</h1>
      <Snippets item={item} />

      {item.type === 'open' ? (
        <textarea
          className="essay" key={id} rows={9} maxLength={MAX_ANSWER} aria-label={t.exam.yourAnswer} placeholder={t.exam.placeholder}
          value={attempt.texts[id] ?? ''} onChange={(e) => { const text = e.target.value; update((a) => ({ ...a, texts: { ...a.texts, [id]: text } })) }}
        />
      ) : (
        <fieldset className="choices">
          <legend className="sr">{item.text}</legend>
          {order.map((option) => (
            <label key={option} className="opt">
              <input type={item.several ? 'checkbox' : 'radio'} name={id} checked={(attempt.picks[id] ?? []).includes(option)} onChange={() => pick(option)} />
              <span>{item.options[option]}</span>
            </label>
          ))}
        </fieldset>
      )}

      <div className="acts">
        {at > 0 && <button type="button" className="btn alt" onClick={() => go(at - 1)}><Icon name="back" />{t.exam.previous}</button>}
        {at + 1 < drawn.length
          ? <button type="button" className="btn" onClick={() => go(at + 1)}>{t.exam.next}<Icon name="next" /></button>
          : <button type="button" className="btn" onClick={() => { setAsking(true); scrollTo(0, 0) }}>{t.exam.finish}</button>}
      </div>
    </div>
  )
}

function Snippets({ item }: { item: ViewItem }) {
  return item.code.map(({ label, html }) => (
    <div key={label} className="code">
      <div className="ctop"><span className="snippet">{label}</span></div>
      <div className="source" tabIndex={0} role="region" aria-label={label} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  ))
}

async function post<T>(url: string, body: object): Promise<T> {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (response.status === 401) location.assign('/login')
  if (!response.ok) throw new Error(String(response.status))
  return (await response.json()) as T
}

function Report({ exam, attempt, assistant, update, onNew }: Running & { assistant: boolean; onNew(): void }) {
  const { set } = useProgress()
  const [error, setError] = useState('')
  const asked = useRef(new Set<string>())
  const heading = useRef<HTMLHeadingElement>(null)
  const { drawn, picks, texts, choices, opens } = attempt
  const itemOf = (id: string) => exam.items.find((i) => i.id === id)!
  const openIds = drawn.filter((d) => itemOf(d.id).type === 'open').map((d) => d.id)

  const correctChoices = useCallback(async () => {
    setError('')
    try {
      const answers = Object.fromEntries(drawn.filter((d) => !openIds.includes(d.id)).map((d) => [d.id, picks[d.id] ?? []]))
      const { results } = await post<{ results: Record<string, Choice> }>('/api/exam', { exam: exam.id, answers })
      update((a) => ({ ...a, choices: results }))
    } catch {
      setError(t.exam.failed)
    }
    // The attempt no longer changes once handed in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam.id, update])

  const correctOpen = useCallback(async (id: string) => {
    asked.current.add(id)
    update((a) => ({ ...a, opens: Object.fromEntries(Object.entries(a.opens).filter(([key]) => key !== id)) }))
    const result = await post<Open>('/api/exam/open', { exam: exam.id, id, answer: texts[id] ?? '' })
      .catch((): Open => ({ model: '', error: t.exam.noReply }))
    update((a) => ({ ...a, opens: { ...a.opens, [id]: result } }))
  }, [exam.id, texts, update])

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    scrollTo(0, 0)
    if (!choices) void correctChoices()
    for (const id of openIds) if (!opens[id] && !asked.current.has(id)) void correctOpen(id)
    // Runs once, when the report opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const waiting = !choices || openIds.some((id) => !opens[id])
  const pointsOf = (letter: string) => exam.parts.find((p) => p.part === letter)!.points
  const scoreOf = (id: string) => choices?.[id]?.score ?? opens[id]?.grading?.score
  const complete = drawn.every((d) => scoreOf(d.id) !== undefined)
  const mark = scoreOn20(drawn.map((d) => ({ score: scoreOf(d.id) ?? 0, points: pointsOf(d.part) })))
  useEffect(() => {
    if (complete) set(`e:${exam.id}`, String(mark))
  }, [complete, mark, exam.id, set])

  const weak = drawn.filter((d) => (scoreOf(d.id) ?? 1) < 0.6)
  const lessons = [...new Map(weak.flatMap((d) => (exam.lessons[d.id] ? [[exam.lessons[d.id].href, exam.lessons[d.id].title] as const] : []))).entries()]

  return (
    <div className="exam report">
      <h1 ref={heading} tabIndex={-1}>{complete ? on20(mark) : waiting ? t.exam.marking : t.exam.toMark}</h1>
      <p role="status" className="soft">
        {complete ? `${t.exam.marked(exam.course)} ${assistant && openIds.length ? t.exam.aiMarked : ''}` : waiting ? t.exam.wait : t.exam.markBelow}
      </p>
      {error && <p className="error" role="alert">{error} <button type="button" className="link" onClick={correctChoices}>{t.retry}</button></p>}

      <ul className="parts">
        {exam.parts.map((part) => {
          const mine = drawn.filter((d) => d.part === part.part)
          const got = mine.reduce((sum, d) => sum + (scoreOf(d.id) ?? 0) * part.points, 0)
          return <li key={part.part}><b>{part.title}</b><span>{number(got)} / {mine.length * part.points}</span></li>
        })}
      </ul>
      {complete && lessons.length > 0 && (
        <p>{t.exam.review}{lessons.map(([href, title], i) => <span key={href}>{i > 0 && ', '}<Link className="link" href={href}>{title}</Link></span>)}</p>
      )}
      <div className="acts"><button type="button" className="btn" onClick={onNew}><Icon name="redo" />{t.exam.again}</button><Link className="btn alt" href="/">{t.backHome}</Link></div>

      {drawn.map((d, i) => {
        const item = itemOf(d.id)
        const score = scoreOf(d.id)
        const points = pointsOf(d.part)
        return (
          <section key={d.id} className="answerback">
            <div className="rtop">
              <h2>{i + 1}. {item.text}</h2>
              {score !== undefined && <span className={score >= 0.6 ? 'tag ok' : 'tag ko'}>{number(score * points)} / {points}</span>}
            </div>
            <Snippets item={item} />
            {item.type === 'choice'
              ? <ChoiceBack item={item} order={d.order} picks={picks[d.id] ?? []} result={choices?.[d.id]} />
              : <OpenBack text={texts[d.id] ?? ''} result={opens[d.id]} assistant={assistant} onRetry={() => correctOpen(d.id)}
                onMark={(grading) => update((a) => ({ ...a, opens: { ...a.opens, [d.id]: { ...a.opens[d.id], grading, error: undefined } } }))} />}
            {assistant && (choices?.[d.id] || opens[d.id]) && (
              <ExplainButton label={t.exam.explain} request={{ mode: 'exam', exam: exam.id, item: d.id, picks: picks[d.id] ?? [], answer: texts[d.id] ?? '' }} />
            )}
          </section>
        )
      })}
    </div>
  )
}

function ChoiceBack({ item, order, picks, result }: { item: ViewItem; order: number[]; picks: number[]; result?: Choice }) {
  return (
    <>
      {order.map((option) => {
        const mine = picks.includes(option)
        const right = result?.correct.includes(option)
        return (
          <div key={option} className={`opt${right ? ' ok' : mine && result ? ' ko' : ''}`}>
            <span>{item.options[option]}</span>
            {result && (right || mine) && <em>{right ? (mine ? t.exam.rightPicked : t.quiz.rightAnswer) : t.exam.yourAnswer}</em>}
          </div>
        )
      })}
      {result && <p className="why">{picks.length === 0 && `${t.exam.noAnswer} `}{result.why}</p>}
    </>
  )
}

const VERDICT: Record<string, string> = { '1': t.exam.met, '0.5': t.exam.partly, '0': t.exam.absent }

/** The student marks each point: without an assistant, or when it fails. */
function SelfMark({ criteria, onMark }: { criteria: string[]; onMark(grading: Grading): void }) {
  const [marks, setMarks] = useState<Record<number, number>>({})

  function mark(i: number, value: number) {
    const next = { ...marks, [i]: value }
    setMarks(next)
    const grading = gradeSelf(criteria, next)
    if (grading) onMark(grading)
  }

  return (
    <>
      <p>{t.exam.markYourself}</p>
      {criteria.map((text, i) => (
        <fieldset key={text} className="selfmark">
          <legend>{text}</legend>
          {[1, 0.5, 0].map((value) => (
            <button key={value} type="button" className={marks[i] === value ? 'btn' : 'btn alt'} aria-pressed={marks[i] === value} onClick={() => mark(i, value)}>{VERDICT[String(value)]}</button>
          ))}
        </fieldset>
      ))}
    </>
  )
}

type OpenBackProps = { text: string; result?: Open; assistant: boolean; onRetry(): void; onMark(grading: Grading): void }

function OpenBack({ text, result, assistant, onRetry, onMark }: OpenBackProps) {
  return (
    <>
      <p className="mine">{text.trim() || t.exam.noAnswer}</p>
      {!result && <p className="soft">{assistant ? t.exam.correcting : t.exam.marking}</p>}
      {result?.error && <p className="error" role="alert">{result.error} <button type="button" className="link" onClick={onRetry}>{t.exam.retry}</button></p>}
      {result?.grading && (
        <>
          <ul className="criteria">
            {result.grading.criteria.map((c) => (
              <li key={c.text}><b className={c.mark === 1 ? 'tag ok' : 'tag ko'}>{VERDICT[String(c.mark)]}</b><div><strong>{c.text}</strong>{c.comment && <p>{c.comment}</p>}</div></li>
            ))}
          </ul>
          {result.grading.summary && <p className="why">{result.grading.summary}</p>}
        </>
      )}
      {result?.model && <details className="miss" open={!result.grading}><summary>{t.exam.model}</summary><p>{result.model}</p></details>}
      {result?.criteria && !result.grading && <SelfMark criteria={result.criteria} onMark={onMark} />}
    </>
  )
}
