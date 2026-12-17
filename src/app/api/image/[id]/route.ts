import { hasSession } from '../../../../lib/guard.ts'
import { notionClient } from '../../../../lib/notion/client.ts'

type ImageBlock = { type?: string; image?: { type: string; file?: { url: string }; external?: { url: string } } }

/** Asks Notion for a fresh link each time, because its file links expire after an hour. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasSession())) return new Response(null, { status: 401 })
  const { id } = await params
  const client = notionClient()
  if (!client || !/^[0-9a-f]{32}$/.test(id)) return new Response(null, { status: 404 })
  try {
    const block = (await client.blocks.retrieve({ block_id: id })) as ImageBlock
    const url = block.type === 'image' ? (block.image?.file?.url ?? block.image?.external?.url) : undefined
    if (!url?.startsWith('https://')) return new Response(null, { status: 404 })
    return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'private, max-age=1800' } })
  } catch {
    return new Response(null, { status: 404 })
  }
}
