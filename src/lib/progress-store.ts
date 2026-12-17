/** The only file that writes to Notion, and only in the data source it is given. */
import { isEntry, mergeEntries, type Entry } from './progress.ts'

type Page = { results: unknown[]; next_cursor: string | null }
export type ProgressClient = {
  dataSources: { query(args: { data_source_id: string; start_cursor?: string; page_size: number }): Promise<Page> }
  pages: {
    create(args: { parent: { type: 'data_source_id'; data_source_id: string }; properties: Record<string, never> }): Promise<unknown>
    update(args: { page_id: string; properties: Record<string, never> }): Promise<unknown>
  }
}
type Row = Entry & { id: string }

const RESULTS: Record<string, string> = { ok: 'Learned', ko: 'To review', read: 'Read' }

function toRow(page: unknown): Row | null {
  const { id, properties } = page as { id: string; properties?: Record<string, { title?: { plain_text: string }[]; rich_text?: { plain_text: string }[] }> }
  const key = properties?.Key?.title?.map((t) => t.plain_text).join('') ?? ''
  const [value, at] = (properties?.Value?.rich_text?.map((t) => t.plain_text).join('') ?? '').split(' ')
  const row = { id, key, value, at: Number(at) }
  return isEntry(row) ? row : null
}

async function rows(client: ProgressClient, source: string): Promise<Row[]> {
  const found: Row[] = []
  let cursor: string | undefined
  do {
    const page = await client.dataSources.query({ data_source_id: source, start_cursor: cursor, page_size: 100 })
    for (const result of page.results) {
      const row = toRow(result)
      if (row) found.push(row)
    }
    cursor = page.next_cursor ?? undefined
  } while (cursor)
  return found
}

const toEntries = (list: Entry[]) => mergeEntries(list.map(({ key, value, at }) => ({ key, value, at })), [])

export async function readRows(client: ProgressClient, source: string): Promise<Entry[]> {
  return toEntries(await rows(client, source))
}

function properties(entry: Entry): Record<string, never> {
  return {
    Key: { title: [{ text: { content: entry.key } }] },
    Value: { rich_text: [{ text: { content: `${entry.value} ${entry.at}` } }] },
    Result: { select: RESULTS[entry.value] ? { name: RESULTS[entry.value] } : null },
    Date: { date: { start: new Date(entry.at).toISOString() } },
  } as unknown as Record<string, never>
}

/** Saves what is newer than Notion, then returns the full merged progress. */
export async function saveRows(client: ProgressClient, source: string, entries: Entry[]): Promise<Entry[]> {
  const known = await rows(client, source)
  for (const entry of mergeEntries(entries, [])) {
    const latest = known.filter((r) => r.key === entry.key).sort((a, b) => b.at - a.at)[0]
    if (latest && latest.at >= entry.at) continue
    if (latest) await client.pages.update({ page_id: latest.id, properties: properties(entry) })
    else await client.pages.create({ parent: { type: 'data_source_id', data_source_id: source }, properties: properties(entry) })
  }
  return mergeEntries(toEntries(known), entries)
}
