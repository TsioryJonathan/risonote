import 'server-only'
import { t } from '../../i18n.ts'
import type { Message } from './request.ts'
import { AssistantError, errorFor, readStream } from './stream.ts'

type Prompt = ({ role: 'system'; content: string } | Message)[]
type Usage = { prompt_tokens: number; completion_tokens: number }

/** Any service with an OpenAI-compatible « chat/completions » route. */
const settings = () => ({
  key: process.env.AI_API_KEY,
  url: (process.env.AI_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, ''),
  model: process.env.AI_MODEL || 'deepseek-flash',
})

/** Without a key, every trace of the assistant is left out of the site. */
export const hasAssistant = () => Boolean(settings().key)

async function call(messages: Prompt, options: object, signal: AbortSignal): Promise<Response> {
  const { key, url, model } = settings()
  if (!key) throw new AssistantError(t.assistant.errors.notConfigured)
  // DeepSeek thinks before answering unless told not to. Other services refuse the option.
  const extra = new URL(url).hostname.endsWith('deepseek.com') ? { thinking: { type: 'disabled' } } : {}
  const response = await fetch(`${url}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, ...extra, ...options }),
    cache: 'no-store',
    signal,
  }).catch((error) => {
    if (signal.aborted) throw error
    throw errorFor(503)
  })
  if (!response.ok) {
    console.error('The AI service answered', response.status)
    throw errorFor(response.status)
  }
  return response
}

/** Only counts are logged, never what was asked or answered. */
const logUsage = (kind: string, usage?: Usage | null) =>
  usage && console.info(`Assistant ${kind}: ${usage.prompt_tokens} tokens in, ${usage.completion_tokens} out`)

export async function* streamText(messages: Prompt, signal: AbortSignal): AsyncGenerator<string> {
  const response = await call(messages, { stream: true, max_tokens: 1500, temperature: 0.3 }, signal)
  if (!response.body) throw errorFor(500)
  yield* readStream(response.body as unknown as AsyncIterable<Uint8Array>, (usage) => logUsage('answer', usage))
}

/** Returns null when the answer is not valid JSON. */
export async function askJson(messages: Prompt, maxTokens: number, signal: AbortSignal, temperature = 0.4): Promise<unknown> {
  const response = await call(messages, { max_tokens: maxTokens, temperature, response_format: { type: 'json_object' } }, signal)
  const body = (await response.json()) as { error?: unknown; choices?: { message?: { content?: string } }[]; usage?: Usage }
  if (body.error) throw errorFor(500)
  logUsage('json', body.usage)
  try {
    return JSON.parse(body.choices?.[0]?.message?.content ?? '')
  } catch {
    return null
  }
}
