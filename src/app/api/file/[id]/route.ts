import { hasSession } from '../../../../lib/guard.ts'
import { notionClient } from '../../../../lib/notion/client.ts'

const FILES = new Set(['image', 'video', 'audio', 'pdf', 'file', 'embed'])
type FileData = { url?: string; file?: { url: string }; external?: { url: string } }

/** Asks Notion for a fresh link each time, because its file links expire after an hour. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasSession())) return new Response(null, { status: 401 })
  const { id } = await params
  const client = notionClient()
  if (!client || !/^[0-9a-f]{32}$/.test(id)) return new Response(null, { status: 404 })
  try {
    const block: object = await client.blocks.retrieve({ block_id: id })
    const { type = '' } = block as { type?: string }
    const data = FILES.has(type) ? (block as Record<string, FileData | undefined>)[type] : undefined
    const url = data?.file?.url ?? data?.external?.url ?? data?.url
    if (!url?.startsWith('https://')) return new Response(null, { status: 404 })
    return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'private, max-age=1800' } })
  } catch {
    return new Response(null, { status: 404 })
  }
}
