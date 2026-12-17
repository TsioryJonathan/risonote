export type Message = { role: 'user' | 'assistant'; content: string }
export type AssistantRequest =
  | { mode: 'chat' | 'oral'; messages: Message[]; course?: string; lessonId?: string; sources: string[] }
  | { mode: 'explain'; questionId: string; picked: string }

export const MAX_MESSAGE = 2000
const MAX_HISTORY = 12

const short = (value: unknown, max = 100) => (typeof value === 'string' && value.length > 0 && value.length <= max ? value : undefined)

export function parseRequest(input: unknown): AssistantRequest | null {
  const { mode, messages, course, lessonId, sources, questionId, picked } = (input ?? {}) as Record<string, unknown>
  if (mode === 'explain') {
    const id = short(questionId)
    const choice = short(picked, 300)
    return id && choice ? { mode, questionId: id, picked: choice } : null
  }
  if ((mode !== 'chat' && mode !== 'oral') || !Array.isArray(messages)) return null
  const history: Message[] = []
  for (const message of messages.slice(-MAX_HISTORY)) {
    const { role, content } = (message ?? {}) as Partial<Message>
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string' || !content.trim()) return null
    if (role === 'user' && content.length > MAX_MESSAGE) return null
    history.push({ role, content: content.slice(0, 8000) })
  }
  if (mode === 'chat' && history.at(-1)?.role !== 'user') return null
  return {
    mode, messages: history, course: short(course), lessonId: short(lessonId),
    sources: Array.isArray(sources) ? sources.filter((s): s is string => Boolean(short(s))).slice(0, 8) : [],
  }
}
