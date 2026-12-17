import { scoreChoice, type ChoiceItem } from '../../../lib/exam.ts'
import { EXAMS } from '../../../lib/exams.ts'
import { hasSession } from '../../../lib/guard.ts'

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const isPicks = (value: unknown): value is number[] => Array.isArray(value) && value.length <= 10 && value.every((v) => Number.isInteger(v))

/** Marks the multiple-choice questions, and only then reveals their answers. */
export async function POST(request: Request) {
  if (!(await hasSession())) return answer({ error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as { exam?: unknown; answers?: unknown } | null
  const exam = EXAMS.find((e) => e.id === body?.exam)
  const given = body?.answers
  if (!exam || !given || typeof given !== 'object') return answer({ error: 'invalid' }, 400)
  const results = Object.entries(given).flatMap(([id, picks]) => {
    const item = exam.items.find((i): i is ChoiceItem => i.id === id && i.type === 'choice')
    return item && isPicks(picks) ? [[id, { score: scoreChoice(picks, item.correct), correct: item.correct, why: item.why }]] : []
  })
  return answer({ results: Object.fromEntries(results) })
}
