export type Question = {
  id: string
  course: string
  topic: string
  /** Notion page id, or exact lesson title, where the notion is explained. */
  lesson: string
  text: string
  code?: string
  answer: string
  wrong: string[]
  why: string
  /** Written by the assistant: shown as such and left out of the progress. */
  ai?: true
}
export type Option = { text: string; correct: boolean }
export type Item = { question: Question; options: Option[] }
export type Count = 10 | 20 | 'all'

function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function buildQuiz(all: Question[], { course, onlyIds, count }: { course?: string; onlyIds?: string[]; count: Count }): Item[] {
  const pool = all.filter((q) => (!course || q.course === course) && (!onlyIds || onlyIds.includes(q.id)))
  return shuffle(pool).slice(0, count === 'all' ? undefined : count).map((question) => ({
    question,
    options: shuffle([{ text: question.answer, correct: true }, ...question.wrong.map((text) => ({ text, correct: false }))]),
  }))
}

export const isAbout = (question: { lesson: string }, lesson: { id: string; title: string }) =>
  question.lesson === lesson.id || question.lesson === lesson.title
