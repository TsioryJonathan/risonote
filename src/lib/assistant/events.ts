import { t } from '../../i18n.ts'

export type Source = { id: string; href: string; course: string; lesson: string; heading: string }
/** One JSON object per line. An answer is complete only when « done » arrives. */
export type AssistantEvent = { sources: Source[] } | { text: string } | { error: string } | { done: true }

/** Calls the assistant and reports each event. Throws a French message when there is no full answer. */
export async function askAssistant(body: object, onEvent: (event: AssistantEvent) => void, signal: AbortSignal): Promise<void> {
  const response = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal })
    .catch((error) => {
      throw signal.aborted ? error : new Error(t.assistant.errors.offline)
    })
  if (response.status === 401) {
    location.assign('/login')
    return
  }
  if (!response.ok || !response.body) throw new Error(t.assistant.errors.refused)
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) throw new Error(t.assistant.errors.interrupted)
    buffer += value
    const lines = buffer.split('\n')
    buffer = lines.pop()!
    for (const line of lines) {
      if (!line) continue
      const event = JSON.parse(line) as AssistantEvent
      if ('error' in event) throw new Error(event.error)
      if ('done' in event) return
      onEvent(event)
    }
  }
}
