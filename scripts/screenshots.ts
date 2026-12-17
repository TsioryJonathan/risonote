/** Takes the pictures of the README, with the Chrome of the machine and no dependency. Used by .github/workflows/screenshots.yml. */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { COOKIE, createSession, sessionKey } from '../src/lib/session.ts'

const SITE = process.env.BASE_URL ?? 'http://localhost:3000'
const LESSON = `/courses/cs1/${'b1'.repeat(16)}`
const EXAM = (JSON.parse(readFileSync('content/exam/example.json', 'utf8')) as { items: { options?: string[]; correct?: number[] }[] }).items
const RIGHT = EXAM.flatMap(({ options = [], correct = [] }) => correct.map((i) => options[i]))

/** A step is a script to run in the page, or a text to type in a field. */
type Step = string | { into: string; text: string }
type Shot = { name: string; path?: string; dark?: boolean; phone?: boolean; height?: number; steps?: Step[] }

const click = (selector: string) => `document.querySelector(${JSON.stringify(selector)}).click()`
const question = (n: number) => click(`.exambar nav button:nth-child(${n})`)
const pickRight = `for (const label of document.querySelectorAll('.choices .opt')) if (${JSON.stringify(RIGHT)}.includes(label.textContent)) label.querySelector('input').click()`
const pickWrong = `[...document.querySelectorAll('.choices .opt')].find((label) => !${JSON.stringify(RIGHT)}.includes(label.textContent)).querySelector('input').click()`
const ESSAY = 'It is for the people who read it. With one clear idea at a time, there is only one thing to check, and when something is wrong they know where to look. A bad name makes them guess, and a wrong guess becomes a bug.'

// Some shots carry on from the one before: an exam in progress is kept by the browser.
const SHOTS: Shot[] = [
  { name: 'home', path: '/' },
  { name: 'dark', path: '/', dark: true },
  { name: 'lesson', path: LESSON },
  { name: 'from-notion', path: '/courses/art1', height: 860, steps: [click('.les')] },
  { name: 'formats', path: `/courses/cs1/${'b3'.repeat(16)}`, steps: [`[...document.querySelectorAll('.note h2')].find((h) => h.textContent === 'Lists').scrollIntoView()`] },
  { name: 'quiz', path: '/quiz', steps: [click('.setup .btn')] },
  { name: 'assistant', path: '/assistant?course=art1', height: 900, steps: [{ into: '.composer textarea', text: 'Why do the colours never line up?' }, click('.composer .btn'), 'document.activeElement.blur()', 'scrollTo(0, 0)'] },
  { name: 'bubble', path: LESSON, steps: [click('.bubble')] },
  { name: 'exam', path: '/exam', height: 860, steps: [click('.examcard .btn'), pickRight, question(2), pickWrong, question(3), pickRight, question(4), pickRight] },
  { name: 'exam-result', height: 860, steps: [question(5), pickRight, question(6), { into: '.essay', text: ESSAY }, click('.exambar .btn'), click('.handin .btn'), '', 'document.activeElement.blur()', 'scrollTo(0, 0)'] },
  { name: 'exam-marking', height: 900, steps: ["[...document.querySelectorAll('.answerback')].at(-1).scrollIntoView(); scrollBy(0, -60)"] },
  { name: 'phone', path: LESSON, phone: true },
]

const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', '--remote-debugging-port=9222', `--user-data-dir=${mkdtempSync(`${tmpdir()}/shots-`)}`, 'about:blank'], { stdio: 'ignore' })
type Result = { data?: string; exceptionDetails?: object }
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function pageAddress(): Promise<string> {
  for (let i = 0; i < 240; i++) {
    const pages = await fetch('http://localhost:9222/json').then((r) => r.json() as Promise<{ type: string; webSocketDebuggerUrl: string }[]>).catch(() => [])
    const page = pages.find((p) => p.type === 'page')
    if (page) return page.webSocketDebuggerUrl
    await wait(250)
  }
  throw new Error('Chrome did not start')
}

try {
  const socket = new WebSocket(await pageAddress())
  await new Promise((open) => socket.addEventListener('open', open, { once: true }))
  let last = 0
  const send = (method: string, params: object = {}) => new Promise<Result>((done, fail) => {
    const id = ++last
    const listen = (event: MessageEvent) => {
      const message = JSON.parse(String(event.data)) as { id?: number; result: Result; error?: { message: string } }
      if (message.id !== id) return
      socket.removeEventListener('message', listen)
      if (message.error) fail(new Error(`${method}: ${message.error.message}`))
      else done(message.result)
    }
    socket.addEventListener('message', listen)
    socket.send(JSON.stringify({ id, method, params }))
  })

  mkdirSync('docs/screenshots', { recursive: true })
  await send('Network.setCookie', { name: COOKIE, value: createSession(sessionKey(), Date.now()), url: SITE })
  const run = async (expression: string) => {
    const { exceptionDetails } = await send('Runtime.evaluate', { expression: `{ ${expression} }` })
    if (exceptionDetails) throw new Error(`${expression}\n${JSON.stringify(exceptionDetails)}`)
  }
  for (const { name, path, dark, phone, height = 760, steps = [] } of SHOTS) {
    await send('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 780, deviceScaleFactor: 2, mobile: true } : { width: 1280, height, deviceScaleFactor: 1, mobile: false })
    if (path) {
      await send('Page.navigate', { url: SITE + path })
      await wait(2500)
    }
    await run(`document.documentElement.dataset.theme = '${dark ? 'dark' : 'light'}'`)
    for (const step of steps) {
      if (typeof step === 'string') await run(step)
      else {
        await run(`document.querySelector(${JSON.stringify(step.into)}).focus()`)
        await send('Input.insertText', { text: step.text })
      }
      await wait(700)
    }
    await wait(800)
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(`docs/screenshots/${name}.png`, Buffer.from(data!, 'base64'))
    console.log(`${name}.png`)
  }
  socket.close()
} finally {
  chrome.kill()
}
