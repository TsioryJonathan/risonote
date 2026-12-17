import { t } from '../../../../i18n.ts'
import { askJson } from '../../../../lib/assistant/provider.ts'
import { pickQuestions } from '../../../../lib/assistant/generated.ts'
import { doubtsAbout, passagesOf, sample, type Passage } from '../../../../lib/assistant/passages.ts'
import { generatePrompt } from '../../../../lib/assistant/prompts.ts'
import { AssistantError } from '../../../../lib/assistant/stream.ts'
import { hasSession } from '../../../../lib/guard.ts'
import { getContent } from '../../../../lib/notion/content.ts'

export const maxDuration = 60

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const text = (value: unknown) => (typeof value === 'string' && value.length > 0 && value.length <= 100 ? value : undefined)

/** Writes up to five questions on a course or a lesson. Nothing is saved. */
export async function POST(request: Request) {
  if (!(await hasSession())) return answer({ error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as { course?: unknown; lessonId?: unknown } | null
  if (!body || typeof body !== 'object') return answer({ error: 'invalid' }, 400)
  try {
    const content = await getContent()
    if (!content.ok) throw new AssistantError(t.assistant.errors.notes)
    const all = passagesOf(content.courses)
    const passages = sample(all, { course: text(body.course), lessonId: text(body.lessonId) }, 8)
    if (!passages.length) throw new AssistantError(t.assistant.errors.noNotes)
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(55_000)])
    // Two batches at once: many questions are dropped by the checks, and one batch may not be enough.
    const halves = passages.length > 1 ? [passages.filter((_, i) => i % 2 === 0), passages.filter((_, i) => i % 2 === 1)] : [passages]
    const write = async (half: Passage[]): Promise<[unknown, Passage[]]> =>
      [await askJson([{ role: 'system', content: generatePrompt(half, doubtsAbout(all, half)) }, { role: 'user', content: 'Write the questions.' }], 4000, signal), half]
    const written = await Promise.allSettled(halves.map(write))
    const batches = written.flatMap((w) => (w.status === 'fulfilled' ? [w.value] : []))
    if (!batches.length) throw (written[0] as PromiseRejectedResult).reason
    const questions = pickQuestions(batches)
    if (!questions.length) throw new AssistantError(t.assistant.errors.poor)
    const links = Object.fromEntries(questions.map((q) => [q.id, passages.find((p) => p.lessonId === q.lesson)!.href]))
    return answer({ questions, links })
  } catch (error) {
    if (!(error instanceof AssistantError)) console.error('Writing questions failed:', (error as Error).name)
    return answer({ error: error instanceof AssistantError ? error.message : t.assistant.errors.slow }, 502)
  }
}
