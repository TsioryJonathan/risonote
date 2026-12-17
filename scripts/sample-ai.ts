/** Plays the AI service while the pictures of the README are taken: its words are written here, and no real service is called. */
import { createServer } from 'node:http'

const COMMENTS: Record<string, string[]> = {
  names: ['You say that people read the code, which is the key point.', 'A wrong guess that turns into a bug is a clear consequence.', 'You say that a better name helps, but you give none. Try "d" against "daysLate".'],
  test: ['One thing to prepare and one result to check: that is the idea.', 'Right, a failure points to a single place.', 'The total is a good start. Add the numbers you would test.'],
}

/** Number of the excerpt that holds these words. */
const numberOf = (system: string, words: string) => {
  const before = system.slice(0, system.indexOf(words))
  return [...before.matchAll(/^\[(\d+)\] /gm)].at(-1)?.[1] ?? '1'
}

const answer = (system: string) => {
  const n = numberOf(system, 'separate pass')
  return `Because **each colour is printed in its own pass** [${n}]. The sheet goes through the machine once per ink, and it moves a little every time.

Where two inks overlap, you also get a third colour, because the inks are translucent [${n}].
[OUTSIDE COURSE]
Printers call this **misregistration**. Many designers let shapes overlap slightly, so that no white gap shows.`
}

createServer(async (request, response) => {
  let body = ''
  for await (const part of request) body += part
  const { stream, messages } = JSON.parse(body) as { stream?: boolean; messages: { content: string }[] }
  const system = messages[0].content
  if (stream) {
    response.writeHead(200, { 'Content-Type': 'text/event-stream' })
    response.write(`data: ${JSON.stringify({ choices: [{ delta: { content: answer(system) }, finish_reason: 'stop' }] })}\n\n`)
    return response.end('data: [DONE]\n\n')
  }
  const comments = system.includes('Names do not matter') ? COMMENTS.names : COMMENTS.test
  const content = system.includes('You mark one open question')
    ? { criteria: comments.map((comment, i) => ({ mark: i < 2 ? 1 : 0.5, comment })), summary: 'The idea is clear and well explained. Finish with a precise example to get every point.' }
    : { words: ['colour', 'pass', 'layers'] }
  response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }))
}).listen(4010)
