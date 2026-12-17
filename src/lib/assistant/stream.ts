import { t } from '../../i18n.ts'

export class AssistantError extends Error {}

export function errorFor(status: number): AssistantError {
  if (status === 401 || status === 403) return new AssistantError(t.assistant.errors.key)
  if (status === 402) return new AssistantError(t.assistant.errors.balance)
  if (status === 429) return new AssistantError(t.assistant.errors.tooMany)
  return new AssistantError(t.assistant.errors.down)
}

type Chunk = {
  error?: unknown
  choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[]
  usage?: { prompt_tokens: number; completion_tokens: number } | null
}

/** Reads a streamed chat completion. Throws when it ends before its last message. */
export async function* readStream(body: AsyncIterable<Uint8Array>, onUsage?: (usage: NonNullable<Chunk['usage']>) => void): AsyncGenerator<string> {
  const decoder = new TextDecoder()
  let buffer = ''
  for await (const part of body) {
    buffer += decoder.decode(part, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop()!
    for (const line of lines) {
      if (!line.startsWith('data:')) continue // blank lines and « : keep-alive »
      const data = line.slice(5).trim()
      if (data === '[DONE]') return
      const chunk = JSON.parse(data) as Chunk
      if (chunk.error) throw errorFor(500)
      if (chunk.usage) onUsage?.(chunk.usage)
      const choice = chunk.choices?.[0]
      if (choice?.delta?.content) yield choice.delta.content
      if (choice?.finish_reason === 'length') yield `\n\n*(${t.assistant.cut})*`
    }
  }
  throw errorFor(500)
}
