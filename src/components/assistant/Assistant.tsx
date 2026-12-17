'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { t } from '../../i18n.ts'
import { askAssistant, type Source } from '../../lib/assistant/events.ts'
import { MAX_MESSAGE } from '../../lib/assistant/request.ts'
import { Icon } from '../Icon.tsx'
import { Answer } from './Answer.tsx'

export type Mode = 'chat' | 'oral'
export type Place = { course: string | null; lesson: { id: string; title: string } | null }
/** A request made from elsewhere on the page. Each one has its own id. */
export type Demand = { id: number; mode: Mode; text?: string }
type Turn = { role: 'user' | 'assistant'; content: string; sources: Source[]; /** Oral: a question waiting for an answer. */ asks?: boolean }
type Talks = Record<Mode, Turn[]>
type Props = { courses: string[]; place: Place; demand: Demand }

const KEY = 'rn-assistant'
const EMPTY: Talks = { chat: [], oral: [] }
const scopeOf = ({ course, lesson }: Place) => (lesson ? 'lesson' : (course ?? 'all'))

/** In the bubble, only the conversation scrolls, never the page or the frame around it. */
function showLatest(turn: HTMLElement | null) {
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  const talk = turn?.closest('.panel .talk')
  if (turn && talk) talk.scrollBy({ top: turn.getBoundingClientRect().top - talk.getBoundingClientRect().top - 14, behavior })
  else turn?.scrollIntoView({ block: 'start', behavior })
}

function restore(): Talks {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? '') as Talks
    return Array.isArray(saved.chat) && Array.isArray(saved.oral) ? saved : EMPTY
  } catch {
    return EMPTY
  }
}

export const ideasFor = ({ course, lesson }: Place): string[] => {
  if (lesson) return t.assistant.ideasLesson
  if (course) return t.assistant.ideasCourse(course)
  return t.assistant.ideas
}

/** The conversation itself, used by the bubble and by the assistant page. */
export function Assistant({ courses, place, demand }: Props) {
  const [mode, setMode] = useState<Mode>(demand.mode)
  const [scope, setScope] = useState(() => scopeOf(place))
  const [talks, setTalks] = useState(EMPTY)
  const [ready, setReady] = useState(false)
  const [draft, setDraft] = useState('')
  const [live, setLive] = useState<Turn | null>(null)
  const [error, setError] = useState('')
  const known = useRef<Talks>(EMPTY)
  const call = useRef<AbortController>(undefined)
  const answered = useRef(0)
  const box = useRef<HTMLTextAreaElement>(null)
  const latest = useRef<HTMLDivElement>(null)

  const turns = talks[mode]
  const waiting = turns.at(-1)?.asks === true
  const busy = live !== null
  const here = scopeOf(place)

  const save = useCallback((which: Mode, next: Turn[]) => {
    known.current = { ...known.current, [which]: next }
    setTalks(known.current)
    try {
      sessionStorage.setItem(KEY, JSON.stringify(known.current))
    } catch {
      // Blocked storage: the conversation lasts until the page is reloaded.
    }
  }, [])

  useEffect(() => {
    known.current = restore()
    setTalks(known.current)
    setReady(true)
    return () => call.current?.abort()
  }, [])

  // Another lesson or course is open: that is now what « this lesson » means.
  useEffect(() => setScope(here), [here, place.lesson?.id])

  async function send(which: Mode, next: Turn[], asks: boolean, on: string) {
    call.current?.abort()
    const controller = new AbortController()
    call.current = controller
    const answer: Turn = { role: 'assistant', content: '', sources: [], ...(asks ? { asks } : {}) }
    save(which, next)
    setLive(answer)
    setError('')
    requestAnimationFrame(() => showLatest(latest.current))
    const keep = () => answer.content && save(which, [...next, { ...answer }])
    try {
      await askAssistant({
        mode: which,
        messages: next.map(({ role, content }) => ({ role, content })),
        ...(on === 'lesson' && place.lesson ? { course: place.course, lessonId: place.lesson.id } : on === 'all' ? {} : { course: on }),
        sources: next.at(-2)?.asks ? next.at(-2)!.sources.map((s) => s.id) : [],
      }, (event) => {
        if (call.current !== controller) return
        if ('sources' in event) answer.sources = event.sources
        if ('text' in event) answer.content += event.text
        setLive({ ...answer })
      }, controller.signal)
      keep()
      box.current?.focus({ preventScroll: true })
    } catch (e) {
      if (controller.signal.aborted) {
        if (!asks) keep()
      } else {
        // The question goes back to the box, so nothing has to be typed again.
        setError((e as Error).message)
        const last = next.at(-1)
        if (last?.role === 'user') {
          setDraft(last.content)
          save(which, next.slice(0, -1))
        }
      }
    } finally {
      if (call.current === controller) setLive(null)
    }
  }

  function submit(content = draft) {
    const text = content.trim()
    if (!ready || !text || busy || text.length > MAX_MESSAGE) return
    setDraft('')
    void send(mode, [...known.current[mode], { role: 'user', content: text, sources: [] }], false, scope)
  }

  useEffect(() => {
    if (!ready || answered.current === demand.id) return
    answered.current = demand.id
    setMode(demand.mode)
    setError('')
    setScope(here)
    if (demand.text) void send(demand.mode, [...known.current[demand.mode], { role: 'user', content: demand.text.slice(0, MAX_MESSAGE), sources: [] }], false, here)
    else requestAnimationFrame(() => {
      if (latest.current?.closest('.panel')) showLatest(latest.current)
      box.current?.focus({ preventScroll: true })
    })
    // Only a new demand matters here, not what the functions close over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, demand])

  function change(next: Mode) {
    setMode(next)
    setError('')
    setDraft('')
  }

  const scopes = [...(place.lesson ? [['lesson', place.lesson.title]] : []), ['all', t.quiz.all], ...courses.map((c) => [c, c])]
  const shown = live ? [...turns, live] : turns

  return (
    <div className="chat">
      <div className="controls">
        <div className="sw" role="group" aria-label={t.assistant.mode}>
          <button type="button" aria-pressed={mode === 'chat'} disabled={busy} onClick={() => change('chat')}><Icon name="chat" />{t.assistant.question}</button>
          <button type="button" aria-pressed={mode === 'oral'} disabled={busy} onClick={() => change('oral')}><Icon name="mic" />{t.assistant.quizMe}</button>
        </div>
        <label><span>{t.assistant.scope}</span> <select aria-label={t.assistant.scope} value={scope} disabled={busy} onChange={(e) => setScope(e.target.value)}>{scopes.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        {turns.length > 0 && !busy && <button type="button" className="iconbtn" aria-label={t.assistant.clear} title={t.assistant.clear} onClick={() => { save(mode, []); setError('') }}><Icon name="trash" /></button>}
      </div>

      <div className="talk">
        {ready && shown.length === 0 && (
          <div className="start">
            {mode === 'chat' ? (
              <>
                <p>{t.assistant.intro}</p>
                <ul>{ideasFor(place).map((idea) => <li key={idea}><button type="button" onClick={() => submit(idea)}>{idea}<Icon name="next" /></button></li>)}</ul>
              </>
            ) : <p>{t.assistant.oralIntro}</p>}
          </div>
        )}
        {shown.map((turn, i) => (
          <div key={i} className={`turn ${turn.role}`} ref={i === shown.length - (busy && shown.length > 1 ? 2 : 1) ? latest : undefined}>
            <p className="who">{turn.role === 'user' ? t.assistant.you : t.assistant.title}</p>
            {turn.role === 'user' ? <p className="mine">{turn.content}</p>
              : turn.content ? <Answer text={turn.content} sources={turn.sources} />
                : <p className="soft">{t.assistant.searching}</p>}
          </div>
        ))}
        <p className="sr" role="status">{busy ? t.assistant.busy : turns.at(-1)?.role === 'assistant' ? t.assistant.done : ''}</p>
        {error && <p className="error" role="alert">{error}</p>}
      </div>

      <div className="foot">
        {mode === 'oral' && !waiting && !busy ? (
          <button type="button" className="btn" disabled={!ready} onClick={() => send('oral', known.current.oral, true, scope)}>{turns.length ? t.assistant.next : t.assistant.ask}</button>
        ) : (
          <form className="composer" onSubmit={(e) => { e.preventDefault(); submit() }}>
            <textarea
              ref={box}
              value={draft}
              rows={2}
              maxLength={MAX_MESSAGE}
              aria-label={mode === 'oral' ? t.assistant.yourAnswer : t.assistant.yourQuestion}
              placeholder={mode === 'oral' ? t.assistant.yourAnswer : t.assistant.yourQuestion}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !matchMedia('(pointer: fine)').matches) return
                e.preventDefault()
                submit()
              }}
            />
            {busy
              ? <button type="button" className="btn alt" onClick={() => call.current?.abort()}><Icon name="stop" />{t.assistant.stop}</button>
              : <button className="btn" disabled={!ready || !draft.trim()}><Icon name="send" />{mode === 'oral' ? t.assistant.answer : t.assistant.send}</button>}
          </form>
        )}
        <p className="soft fine">{t.assistant.warning}</p>
      </div>
    </div>
  )
}
