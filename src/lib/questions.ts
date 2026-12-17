/** Import this from server code only: files sent to the browser are public, the questions are not. */
import example from '../../content/quiz/example.json' with { type: 'json' }
import type { Question } from './quiz.ts'

/** Add your own files here. */
export const QUESTIONS: Question[] = [...example]
