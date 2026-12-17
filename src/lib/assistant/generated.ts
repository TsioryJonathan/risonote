import type { Question } from '../quiz.ts'
import type { Passage } from './passages.ts'

const isText = (value: unknown, max: number): value is string => typeof value === 'string' && value.trim() !== '' && value.length <= max

/** Keeps at most five well-formed questions. The rest is dropped, never repaired. */
export const validateGenerated = (input: unknown, passages: Passage[]) => pickQuestions([[input, passages]])

/** Each batch is what the assistant wrote, with the passages it was given. */
export function pickQuestions(batches: [unknown, Passage[]][]): Question[] {
  const list = batches.flatMap(([input, passages]) => {
    const questions = (input as { questions?: unknown } | null)?.questions
    return Array.isArray(questions) ? questions.map((item) => ({ item: item as unknown, passages })) : []
  })
  const seen = new Set<string>()
  const balanced: Question[] = []
  const longer: Question[] = []
  const shorter: Question[] = []
  for (const { item, passages } of list) {
    const { question, answer: right, wrong: others, why, source } = (item ?? {}) as Record<string, unknown>
    const passage = typeof source === 'number' ? passages[source - 1] : undefined
    if (!passage || !isText(question, 300) || !isText(right, 200) || !isText(why, 600)) continue
    if (/\bexcerpts?\b|\bextraits?\b/i.test(`${question} ${why}`)) continue // the reader does not see the passages
    if (!Array.isArray(others) || others.length !== 3 || !others.every((f) => isText(f, 200))) continue
    const options = [right, ...(others as string[])].map((o) => o.trim())
    if (new Set(options.map((o) => o.toLowerCase())).size !== 4) continue
    // An answer that stands out by its length gives itself away.
    const name = question.trim().toLowerCase()
    if (seen.has(name)) continue
    seen.add(name)
    const [answer, ...wrong] = options.map((o) => o.length)
    const longest = Math.max(...wrong)
    if (answer > longest * 1.3 + 5) continue
    const group = answer > longest ? longer : answer < Math.min(...wrong) ? shorter : balanced
    group.push({
      id: `ai-${crypto.randomUUID()}`, course: passage.course, topic: passage.lesson, lesson: passage.lessonId,
      text: question.trim(), answer: options[0], wrong: options.slice(1), why: why.trim(), ai: true,
    })
  }
  return [...balanced, ...shorter.slice(0, 2), ...longer.slice(0, 1)].slice(0, 5)
}
