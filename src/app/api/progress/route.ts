import { hasSession } from '../../../lib/guard.ts'
import { notionClient, usesDemoNotes } from '../../../lib/notion/client.ts'
import { PROGRESS_SOURCE } from '../../../lib/notion/config.ts'
import { readRows, saveRows, type ProgressClient } from '../../../lib/progress-store.ts'
import { sanitize, type Entry } from '../../../lib/progress.ts'

export const maxDuration = 60

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

async function run(task: (client: ProgressClient) => Promise<Entry[]>) {
  const client = notionClient()
  // Without a progress database, the browser copy is the only one.
  if (usesDemoNotes() || !client || !PROGRESS_SOURCE) return answer({ entries: [] })
  try {
    return answer({ entries: await task(client as unknown as ProgressClient) })
  } catch (error) {
    console.error('Syncing progress failed:', (error as { code?: string }).code ?? 'unknown')
    return answer({ error: 'unavailable' }, 502)
  }
}

export async function GET() {
  if (!(await hasSession())) return answer({ error: 'unauthorized' }, 401)
  return run((client) => readRows(client, PROGRESS_SOURCE))
}

export async function POST(request: Request) {
  if (!(await hasSession())) return answer({ error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as { entries?: unknown; now?: unknown } | null
  const entries = sanitize(body?.entries, Date.now(), body?.now)
  if (!entries) return answer({ error: 'invalid' }, 400)
  return run((client) => saveRows(client, PROGRESS_SOURCE, entries))
}
