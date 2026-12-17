/** Import this from server code only: it holds the answers. */
import example from '../../content/exam/example.json' with { type: 'json' }
import type { Exam } from './exam.ts'

/** Add your own files here. An empty list hides the mock exam. */
export const EXAMS: Exam[] = [example as Exam]
