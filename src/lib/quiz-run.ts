import type { Item } from './quiz.ts'

export type RunState = { items: Item[]; i: number; picked: number | null; missed: string[]; done: boolean }
export type RunAction = { type: 'answer'; index: number } | { type: 'next' } | { type: 'redo' }

export const startRun = (items: Item[]): RunState => ({ items, i: 0, picked: null, missed: [], done: items.length === 0 })

export function quizReducer(state: RunState, action: RunAction): RunState {
  switch (action.type) {
    case 'answer': {
      const item = state.items[state.i]
      const option = item?.options[action.index]
      if (state.done || state.picked !== null || !option) return state
      return { ...state, picked: action.index, missed: option.correct ? state.missed : [...state.missed, item.question.id] }
    }
    case 'next': {
      if (state.done || state.picked === null) return state
      const i = state.i + 1
      return i < state.items.length ? { ...state, i, picked: null } : { ...state, picked: null, done: true }
    }
    case 'redo':
      return startRun(state.items.filter((item) => state.missed.includes(item.question.id)))
  }
}
