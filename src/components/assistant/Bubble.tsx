'use client'

import { usePathname } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { t } from '../../i18n.ts'
import { MAX_MESSAGE } from '../../lib/assistant/request.ts'
import type { LightCourse } from '../../lib/light.ts'
import { Icon } from '../Icon.tsx'
import { SourceLinks } from './Answer.tsx'
import { Assistant, ideasFor, type Demand, type Mode, type Place } from './Assistant.tsx'

type Open = (mode: Mode, text?: string) => void
/** Null when the assistant is turned off. */
const Context = createContext<Open | null>(null)

/** Where the reader is, so that « this lesson » means the one on screen. */
function placeOf(path: string, courses: LightCourse[]): Place {
  const [, root, slug, id] = path.split('/')
  const course = root === 'courses' ? courses.find((c) => c.slug === slug) : undefined
  return { course: course?.code ?? null, lesson: course?.lessons.find((l) => l.id === id) ?? null }
}

/** Floating assistant, kept open and intact while moving between pages. */
export function BubbleProvider({ enabled, courses, children }: { enabled: boolean; courses: LightCourse[]; children: ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const [demand, setDemand] = useState<Demand>({ id: 0, mode: 'chat' })
  const button = useRef<HTMLButtonElement>(null)
  const place = useMemo(() => placeOf(path, courses), [path, courses])
  // The assistant has its own page, and during a quiz or an exam it would give the answers.
  const hidden = !enabled || courses.length === 0 || ['/assistant', '/quiz', '/exam'].includes(path)

  const ask = useCallback<Open>((mode, text) => {
    setDemand((d) => ({ id: d.id + 1, mode, text }))
    setOpen(true)
  }, [])

  function close() {
    setOpen(false)
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }))
  }

  const links = useMemo(() => ({ onClick: () => { if (matchMedia('(max-width: 800px)').matches) setOpen(false) } }), [])
  useEffect(() => { if (hidden) setOpen(false) }, [hidden])

  return (
    <Context value={enabled ? ask : null}>
      {children}
      {!hidden && (
        <>
          {/* Hidden rather than removed, so that closing does not stop an answer. */}
          {demand.id > 0 && (
            <section className="panel" hidden={!open} role="dialog" aria-label={t.assistant.title} onKeyDown={(e) => e.key === 'Escape' && close()}>
              <div className="ptop">
                <b>{t.assistant.title}</b>
                <span className="soft">{place.lesson?.title ?? place.course ?? t.quiz.all}</span>
                <button type="button" className="iconbtn" aria-label={t.assistant.close} title={t.assistant.close} onClick={close}><Icon name="close" /></button>
              </div>
              <SourceLinks value={links}>
                <Assistant courses={courses.map((c) => c.code)} place={place} demand={demand} />
              </SourceLinks>
            </section>
          )}
          {!open && (
            <button ref={button} type="button" className="bubble" aria-label={t.assistant.open} title={t.assistant.open} onClick={() => ask(demand.mode)}>
              <Icon name="chat" />
            </button>
          )}
        </>
      )}
    </Context>
  )
}

/** The invitation shown in course and lesson pages. It opens the bubble with the question. */
export function AskHere({ place }: { place: Place }) {
  const ask = useContext(Context)
  const [text, setText] = useState('')

  if (!ask) return null
  const open = ask

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    open('chat', text.trim())
    setText('')
  }

  return (
    <section className="ask" aria-labelledby="ask-title">
      <h2 id="ask-title">{place.lesson ? t.assistant.askLesson : t.assistant.askCourse}</h2>
      <form onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_MESSAGE} placeholder={t.assistant.write} aria-label={t.assistant.yourQuestion} autoComplete="off" />
        <button className="btn" disabled={!text.trim()}><Icon name="send" />{t.assistant.submit}</button>
      </form>
      <div className="sw">
        {ideasFor(place).map((idea) => <button key={idea} type="button" onClick={() => open('chat', idea)}>{idea}</button>)}
        <button type="button" onClick={() => open('oral')}><Icon name="mic" />{t.assistant.quizMe}</button>
      </div>
    </section>
  )
}
