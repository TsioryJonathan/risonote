import 'server-only'
import { Client } from '@notionhq/client'
import type { NotionReader, RawBlock } from './types.ts'

export function notionClient(): Client | null {
  const auth = process.env.NOTION_TOKEN
  return auth ? new Client({ auth }) : null
}

export const usesDemoNotes = () => process.env.DEMO_NOTES === '1'

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Notion accepts about three requests per second: few at a time, and retry when told to slow down. */
export function notionReader(client: Client): NotionReader {
  let active = 0
  const queue: (() => void)[] = []

  async function limited<T>(task: () => Promise<T>): Promise<T> {
    if (active >= 3) await new Promise<void>((go) => queue.push(go))
    active++
    try {
      for (let attempt = 1; ; attempt++) {
        try {
          return await task()
        } catch (error) {
          if ((error as { code?: string }).code !== 'rate_limited' || attempt === 4) throw error
          await wait(attempt * 1000)
        }
      }
    } finally {
      active--
      queue.shift()?.()
    }
  }

  return {
    async children(id) {
      const blocks: RawBlock[] = []
      let cursor: string | undefined
      do {
        const page = await limited(() => client.blocks.children.list({ block_id: id, start_cursor: cursor, page_size: 100 }))
        blocks.push(...(page.results as unknown as RawBlock[]))
        cursor = page.next_cursor ?? undefined
      } while (cursor)
      return blocks
    },
  }
}
