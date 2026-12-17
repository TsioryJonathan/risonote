/** Takes the pictures of the README, with the Chrome of the machine and no dependency. Used by .github/workflows/screenshots.yml. */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { COOKIE, createSession, sessionKey } from '../src/lib/session.ts'

const SITE = process.env.BASE_URL ?? 'http://localhost:3000'
const LESSON = `/courses/cs1/${'b1'.repeat(16)}`
type Shot = { name: string; path: string; dark?: boolean; phone?: boolean; click?: string }
const SHOTS: Shot[] = [
  { name: 'home', path: '/' },
  { name: 'dark', path: '/', dark: true },
  { name: 'lesson', path: LESSON },
  { name: 'formats', path: `/courses/cs1/${'b3'.repeat(16)}` },
  { name: 'quiz', path: '/quiz', click: '.setup .btn' },
  { name: 'exam', path: '/exam' },
  { name: 'assistant', path: LESSON, click: '.bubble' },
  { name: 'phone', path: LESSON, phone: true },
]

const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', '--remote-debugging-port=9222', `--user-data-dir=${mkdtempSync(`${tmpdir()}/shots-`)}`, 'about:blank'], { stdio: 'ignore' })
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function pageAddress(): Promise<string> {
  for (let i = 0; i < 40; i++) {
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
  const send = (method: string, params: object = {}) => new Promise<{ data?: string }>((done, fail) => {
    const id = ++last
    const listen = (event: MessageEvent) => {
      const message = JSON.parse(String(event.data)) as { id?: number; result: { data?: string }; error?: { message: string } }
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
  for (const { name, path, dark, phone, click } of SHOTS) {
    await send('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 780, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: SITE + path })
    await wait(2500)
    await send('Runtime.evaluate', { expression: `document.documentElement.dataset.theme='${dark ? 'dark' : 'light'}';${click ? `document.querySelector('${click}').click()` : ''}` })
    await wait(800)
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(`docs/screenshots/${name}.png`, Buffer.from(data!, 'base64'))
    console.log(`${name}.png`)
  }
  socket.close()
} finally {
  chrome.kill()
}
