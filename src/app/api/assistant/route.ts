import { t } from '../../../i18n.ts'
import { askJson, streamText } from '../../../lib/assistant/provider.ts'
import type { AssistantEvent } from '../../../lib/assistant/events.ts'
import { doubtsAbout, passagesOf, sample, type Passage } from '../../../lib/assistant/passages.ts'
import { chatPrompt, examExplainPrompt, explainPrompt, oralAskPrompt, oralCheckPrompt, rewritePrompt } from '../../../lib/assistant/prompts.ts'
import { parseRequest, type AssistantRequest, type Message } from '../../../lib/assistant/request.ts'
import { retrieve } from '../../../lib/assistant/retrieve.ts'
import { AssistantError, errorFor } from '../../../lib/assistant/stream.ts'
import { EXAMS } from '../../../lib/exams.ts'
import { hasSession } from '../../../lib/guard.ts'
import { getContent } from '../../../lib/notion/content.ts'
import { QUESTIONS } from '../../../lib/questions.ts'

export const maxDuration = 60

/** Numbers of earlier answers point to other passages, so they are removed from the history. */
const withoutNumbers = (messages: Message[]) =>
  messages.map((m) => (m.role === 'assistant' ? { ...m, content: m.content.replace(/\s?\[\d{1,2}\]/g, '') } : m))

/** Search words for the last question. Without them, the question itself is searched. */
async function keywords(messages: Message[], titles: string[], lesson: string | undefined, signal: AbortSignal): Promise<string> {
  try {
    const recent = withoutNumbers(messages).slice(-5).map((m) => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${m.content.slice(0, 600)}`)
    const answer = await askJson(
      [{ role: 'system', content: rewritePrompt(titles) }, { role: 'user', content: [lesson ? `Open lesson: ${lesson}` : '', ...recent].join('\n') }],
      200,
      AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    )
    const words = (answer as { words?: unknown } | null)?.words
    return Array.isArray(words) ? words.filter((w) => typeof w === 'string').slice(0, 12).join(' ') : ''
  } catch (error) {
    // A wrong key or an empty balance will fail the answer too: say it now.
    if (error instanceof AssistantError && error.message !== errorFor(503).message) throw error
    return ''
  }
}

async function prepare(request: AssistantRequest, signal: AbortSignal): Promise<{ passages: Passage[]; prompt: string; messages: Message[] }> {
  const content = await getContent()
  if (!content.ok) throw new AssistantError(t.assistant.errors.notes)
  const all = passagesOf(content.courses)

  if (request.mode === 'explain') {
    const question = QUESTIONS.find((q) => q.id === request.questionId)
    if (!question?.wrong.includes(request.picked)) throw new AssistantError(t.assistant.errors.gone)
    const passages = retrieve(`${question.text} ${question.answer} ${question.topic}`, all, { course: question.course, limit: 4 })
    return { passages, prompt: explainPrompt(passages, question, request.picked), messages: [{ role: 'user', content: t.assistant.explainRequest }] }
  }

  if (request.mode === 'exam') {
    const exam = EXAMS.find((e) => e.id === request.exam)
    const item = exam?.items.find((i) => i.id === request.item)
    if (!exam || !item) throw new AssistantError(t.assistant.errors.gone)
    const answer = item.type === 'open' ? item.model : item.correct.map((i) => item.options[i]).join(' ')
    const passages = retrieve(`${item.text} ${answer}`, all, { course: exam.course, limit: 5 })
    return { passages, prompt: examExplainPrompt(passages, item, request.picks, request.answer), messages: [{ role: 'user', content: t.exam.explainRequest }] }
  }

  const { mode, messages, course, lessonId, sources } = request
  if (mode === 'oral') {
    if (messages.at(-1)?.role === 'user') {
      const passages = all.filter((p) => sources.includes(p.id))
      return { passages, prompt: oralCheckPrompt(passages, t.assistant.verdicts), messages }
    }
    const passages = sample(all, { course, lessonId }, 2)
    if (!passages.length) throw new AssistantError(t.assistant.errors.noNotes)
    return { passages, prompt: oralAskPrompt(passages, doubtsAbout(all, passages)), messages: [...withoutNumbers(messages), { role: 'user', content: t.assistant.askRequest }] }
  }

  const last = messages[messages.length - 1].content
  const lesson = all.find((p) => p.lessonId === lessonId)?.lesson
  const passages = retrieve(`${last} ${await keywords(messages, content.courses.map((c) => [c.code, c.title].filter(Boolean).join(': ')), lesson, signal)}`, all, { course, lessonId, limit: 8 })
  return { passages, prompt: chatPrompt(passages, lesson), messages: withoutNumbers(messages) }
}

export async function POST(request: Request) {
  if (!(await hasSession())) return Response.json({ error: 'unauthorized' }, { status: 401 })
  const parsed = parseRequest(await request.json().catch(() => null))
  if (!parsed) return Response.json({ error: 'invalid' }, { status: 400 })

  const stop = new AbortController()
  const signal = AbortSignal.any([request.signal, stop.signal, AbortSignal.timeout(55_000)])
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AssistantEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
      try {
        const { passages, prompt, messages } = await prepare(parsed, signal)
        send({ sources: passages.map(({ id, href, course, lesson, heading }) => ({ id, href, course, lesson, heading })) })
        for await (const text of streamText([{ role: 'system', content: prompt }, ...messages], signal)) send({ text })
        send({ done: true })
      } catch (error) {
        if (stop.signal.aborted || request.signal.aborted) return
        if (!(error instanceof AssistantError)) console.error('Assistant failed:', (error as Error).name)
        send({ error: error instanceof AssistantError ? error.message : errorFor(503).message })
      } finally {
        try {
          controller.close()
        } catch {
          // The reader has already left.
        }
      }
    },
    cancel: () => stop.abort(),
  })
  return new Response(body, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' } })
}
