'use client'

import { useEffect, useRef, useState } from 'react'
import { t } from '../../i18n.ts'
import { askAssistant, type Source } from '../../lib/assistant/events.ts'
import { Icon } from '../Icon.tsx'
import { Answer } from './Answer.tsx'

/** `request` is what the assistant route receives, and `label` what the button says. */
export function ExplainButton({ request, label }: { request: object; label: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [text, setText] = useState('')
  const [sources, setSources] = useState<Source[]>([])
  const [error, setError] = useState('')
  const call = useRef<AbortController>(undefined)
  useEffect(() => () => call.current?.abort(), [])

  async function explain() {
    const controller = new AbortController()
    call.current = controller
    setState('busy')
    setText('')
    setError('')
    try {
      await askAssistant(request, (event) => {
        if ('sources' in event) setSources(event.sources)
        if ('text' in event) setText((t) => t + event.text)
      }, controller.signal)
      setState('done')
    } catch (e) {
      if (controller.signal.aborted) return
      setError((e as Error).message)
      setState('idle')
    }
  }

  return (
    <div className="explain">
      {state !== 'done' && (
        <button type="button" className="btn alt" disabled={state === 'busy'} onClick={explain}>
          <Icon name="idea" />{state === 'busy' ? t.assistant.searching : error ? t.assistant.explainAgain : label}
        </button>
      )}
      {text && <Answer text={text} sources={sources} />}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
