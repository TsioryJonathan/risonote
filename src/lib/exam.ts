import { t } from '../i18n.ts'

type Base = { id: string; part: string; lesson: string; text: string }
export type Snippet = { label: string; source: string; language?: string }
export type ChoiceItem = Base & { type: 'choice'; options: string[]; correct: number[]; why: string; code?: Snippet[] }
export type OpenItem = Base & { type: 'open'; criteria: string[]; model: string }
export type ExamItem = ChoiceItem | OpenItem
export type Part = { part: string; title: string; points: number }
export type Plan = { part: string; count: number }[]
export type Exam = { id: string; course: string; title: string; minutes: number; parts: Part[]; plan: Plan; items: ExamItem[] }

/** What the browser gets during the exam: no answer, no marking guide. */
export type PublicItem = { id: string; part: string; text: string; type: 'choice' | 'open'; options: string[]; several: boolean; code: Snippet[] }
/** A question of one attempt, with its options in the order shown. */
export type Drawn = { id: string; part: string; order: number[] }

export type Criterion = { text: string; mark: number; comment: string }
export type Grading = { score: number; criteria: Criterion[]; summary: string }

export const MAX_ANSWER = 3000

export function publicItem(item: ExamItem): PublicItem {
  const choice = item.type === 'choice'
  return {
    id: item.id, part: item.part, text: item.text, type: item.type,
    options: choice ? item.options : [], several: choice && item.correct.length > 1, code: choice ? (item.code ?? []) : [],
  }
}

function shuffle<T>(list: T[]): T[] {
  return list.map((value) => ({ value, at: Math.random() })).sort((a, b) => a.at - b.at).map((x) => x.value)
}

export function draw(items: PublicItem[], plan: Plan): Drawn[] {
  return plan.flatMap(({ part, count }) =>
    shuffle(items.filter((i) => i.part === part)).slice(0, count).map(({ id, options }) => ({ id, part, order: shuffle(options.map((_, i) => i)) })))
}

/** From 0 to 1. With several right answers, a wrong one cancels a right one. */
export function scoreChoice(picked: number[], correct: number[]): number {
  const chosen = [...new Set(picked)]
  const right = chosen.filter((p) => correct.includes(p)).length
  return Math.max(0, (right - (chosen.length - right)) / correct.length)
}

/** Marks an answer without the assistant when there is nothing to read. */
export function gradeOpen(answer: string, item: OpenItem): Grading | null {
  if (answer.trim()) return null
  return { score: 0, criteria: item.criteria.map((text) => ({ text, mark: 0, comment: '' })), summary: t.exam.noAnswer }
}

const average = (criteria: { mark: number }[]) => criteria.reduce((sum, c) => sum + c.mark, 0) / criteria.length

/** Marks given by the student, when there is no assistant. Null until every point has one. */
export function gradeSelf(criteria: string[], marks: Record<number, number>): Grading | null {
  const list = criteria.flatMap((text, i) => (marks[i] === undefined ? [] : [{ text, mark: marks[i], comment: '' }]))
  return list.length === criteria.length ? { score: average(list), criteria: list, summary: '' } : null
}

export function parseGrading(input: unknown, item: OpenItem): Grading | null {
  const { criteria: given, summary } = (input ?? {}) as { criteria?: unknown; summary?: unknown }
  if (!Array.isArray(given) || given.length !== item.criteria.length || typeof summary !== 'string') return null
  const criteria: Criterion[] = []
  for (const [i, entry] of given.entries()) {
    const { mark, comment } = (entry ?? {}) as { mark?: unknown; comment?: unknown }
    if ((mark !== 0 && mark !== 0.5 && mark !== 1) || typeof comment !== 'string') return null
    criteria.push({ text: item.criteria[i], mark, comment: comment.slice(0, 600) })
  }
  return { score: average(criteria), criteria, summary: summary.slice(0, 1000) }
}

/** Rounded to the nearest half point. */
export function scoreOn20(marks: { score: number; points: number }[]): number {
  const total = marks.reduce((sum, m) => sum + m.points, 0)
  return total ? Math.round((marks.reduce((sum, m) => sum + m.score * m.points, 0) / total) * 40) / 2 : 0
}
