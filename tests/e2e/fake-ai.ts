/** Stands in for the AI service in CI. The last user message chooses the behaviour. */
import { createServer } from 'node:http'

const sse = (data: object) => `data: ${JSON.stringify(data)}\n\n`
const piece = (content: string, finish: string | null = null) => sse({ choices: [{ delta: { content }, finish_reason: finish }] })

createServer(async (request, response) => {
  let body = ''
  for await (const part of request) body += part
  const { stream, messages } = JSON.parse(body) as { stream?: boolean; messages: { role: string; content: string }[] }
  const system = messages[0].content
  const last = messages.at(-1)!.content
  if (request.headers.authorization !== 'Bearer ci-ai-key') return response.writeHead(401).end()
  if (last.includes('BALANCE')) return response.writeHead(402).end('{}')

  if (!stream) {
    const question = { question: 'What does a clear name do?', answer: 'It saves guessing', wrong: ['It makes the code run faster', 'It hides a bug', 'It replaces the tests'], why: 'It says what the thing is for.', source: 1 }
    const marks = { criteria: Array(last.includes('INCOMPLETE') ? 1 : 3).fill({ mark: 0.5, comment: 'A little vague.' }), summary: 'Be more precise.' }
    const content = system.includes('You mark one open question') ? marks : system.includes('"words"') ? { words: ['drum', 'stencil'] } : { questions: [question, { ...question, question: 'Other?', source: 99 }] }
    return response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }))
  }
  response.writeHead(200, { 'Content-Type': 'text/event-stream' })
  response.write(': keep-alive\n\n')
  response.write(piece(system.includes('SECRET') ? 'LEAK' : 'One ink at a time [1].'))
  if (last.includes('CUT')) return response.end()
  response.write(piece(`\n[OUTSIDE COURSE]\n${system.includes('wrapped around a drum') ? 'notes received' : 'no notes'}`))
  response.write(piece('', 'stop'))
  response.end('data: [DONE]\n\n')
}).listen(4010)
