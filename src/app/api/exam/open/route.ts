import { t } from '../../../../i18n.ts'
import { askJson, hasAssistant } from '../../../../lib/assistant/provider.ts'
import { examPrompt } from '../../../../lib/assistant/prompts.ts'
import { AssistantError } from '../../../../lib/assistant/stream.ts'
import { gradeOpen, MAX_ANSWER, parseGrading, type OpenItem } from '../../../../lib/exam.ts'
import { EXAMS } from '../../../../lib/exams.ts'
import { hasSession } from '../../../../lib/guard.ts'

export const maxDuration = 60

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Marks one open answer. The guide and the model answer always come back, so the student can do it when the assistant cannot. */
export async function POST(request: Request) {
  if (!(await hasSession())) return reply({ error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as { exam?: unknown; id?: unknown; answer?: unknown } | null
  const item = EXAMS.find((e) => e.id === body?.exam)?.items.find((i): i is OpenItem => i.id === body?.id && i.type === 'open')
  const text = body?.answer
  if (!item || typeof text !== 'string' || text.length > MAX_ANSWER) return reply({ error: 'invalid' }, 400)

  const { model, criteria } = item
  const empty = gradeOpen(text, item)
  if (empty) return reply({ model, criteria, grading: empty })
  if (!hasAssistant()) return reply({ model, criteria })
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)])
    // One more try when the answer does not follow the marking guide.
    for (let attempt = 0; attempt < 2; attempt++) {
      const grading = parseGrading(await askJson([{ role: 'system', content: examPrompt(item) }, { role: 'user', content: text }], 1200, signal, 0), item)
      if (grading) return reply({ model, criteria, grading })
    }
    throw new AssistantError(t.exam.unmarkable)
  } catch (error) {
    if (!(error instanceof AssistantError)) console.error('Correcting failed:', (error as Error).name)
    return reply({ model, criteria, error: error instanceof AssistantError ? error.message : t.exam.slow })
  }
}
