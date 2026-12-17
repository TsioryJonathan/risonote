import { locale, t } from '../../i18n.ts'
import { HIDDEN, ROOT } from './config.ts'
import { splitLessons } from './split.ts'
import type { Block, Content, Course, NotionReader, RawBlock, Text } from './types.ts'

type RawText = {
  plain_text: string
  href: string | null
  type: string
  annotations: { bold: boolean; italic: boolean; strikethrough: boolean; underline: boolean; code: boolean; color?: string }
  mention?: { type: string; date?: { start: string; end: string | null } }
}

const dashless = (id: string) => id.replaceAll('-', '')

const day = (date: string) => (/^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date).toLocaleDateString(locale, { dateStyle: 'long', timeZone: 'UTC' }) : date)

function toText(raw: RawText): Text {
  const a = raw.annotations
  const text: Text = { text: raw.plain_text }
  if (a.bold) text.bold = true
  if (a.italic) text.italic = true
  if (a.strikethrough) text.strike = true
  if (a.underline) text.underline = true
  if (a.code) text.code = true
  if (raw.type === 'equation') text.math = true
  if (raw.href) text.href = raw.href
  if (a.color && a.color !== 'default') text.color = a.color
  if (raw.type === 'mention') {
    text.mention = true
    const date = raw.mention?.date
    if (date) text.text = [date.start, date.end].filter((d) => d !== null).map(day).join(' → ')
  }
  return text
}

/** Links that Notion signs stop working after an hour, so they are left out. */
function addressOf(data: Record<string, unknown>): string | undefined {
  const url = data.url ?? (data.external as { url?: unknown } | undefined)?.url
  return typeof url === 'string' && url && !url.includes('X-Amz-') ? url : undefined
}

/** Keeps only what the site displays, which also keeps the cache small. */
export function compact(raw: RawBlock, children: Block[] = []): Block {
  const data = (raw[raw.type] ?? {}) as Record<string, unknown>
  const block: Block = { id: dashless(raw.id), type: raw.type, text: [], children }
  if (Array.isArray(data.rich_text)) block.text = data.rich_text.map(toText)
  if (typeof data.title === 'string') block.text = [{ text: data.title }]
  if (typeof data.expression === 'string') block.text = [{ text: data.expression, math: true }]
  if (Array.isArray(data.caption) && data.caption.length) {
    if (block.text.length) block.caption = data.caption.map(toText)
    else block.text = data.caption.map(toText)
  }
  if (typeof data.checked === 'boolean') block.checked = data.checked
  if (typeof data.language === 'string') block.language = data.language
  if (Array.isArray(data.cells)) block.cells = (data.cells as RawText[][]).map((cell) => cell.map(toText))
  if (data.has_column_header === true) block.columnHeader = true
  if (data.has_row_header === true) block.rowHeader = true
  if (data.is_toggleable === true) block.toggleable = true
  if (typeof data.color === 'string' && data.color !== 'default') block.color = data.color
  if (typeof data.list_start_index === 'number') block.start = data.list_start_index
  if (typeof data.list_format === 'string') block.format = data.list_format
  if (typeof data.width_ratio === 'number') block.ratio = data.width_ratio
  if (typeof data.name === 'string' && data.name) block.name = data.name
  const url = addressOf(data)
  if (url) block.url = url
  const linked = data.page_id ?? data.database_id
  if (raw.type === 'link_to_page' && typeof linked === 'string') block.url = `https://www.notion.so/${dashless(linked)}`
  const icon = data.icon as { type?: string; emoji?: string } | null | undefined
  if (icon?.type === 'emoji') block.icon = icon.emoji
  return block
}

async function readBlocks(reader: NotionReader, id: string): Promise<Block[]> {
  return Promise.all(
    (await reader.children(id)).map(async (raw) => {
      const nested = raw.has_children && raw.type !== 'child_page' && raw.type !== 'child_database'
      return compact(raw, nested ? await readNested(reader, dashless(raw.id)) : [])
    }),
  )
}

/** A part that Notion refuses to give is marked, instead of hiding every course. */
async function readNested(reader: NotionReader, id: string): Promise<Block[]> {
  try {
    return await readBlocks(reader, id)
  } catch (error) {
    const { code } = error as { code?: string }
    if (code !== 'object_not_found' && code !== 'validation_error') throw error
    return [{ id: `${id}-unreadable`, type: 'unreadable', text: [], children: [] }]
  }
}

const slugify = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export type RawCourse = Omit<Course, 'slug'>

export async function readCourse(reader: NotionReader, page: Block): Promise<RawCourse> {
  const blocks = await readBlocks(reader, page.id)
  const children = blocks.filter((b) => b.type === 'child_page' && !HIDDEN.includes(b.id))
  const childPages = new Map(await Promise.all(children.map(async (b) => [b.id, await readNested(reader, b.id)] as const)))
  const [code, ...rest] = page.text.map((t) => t.text).join('').split(/ [·–-] /)
  return {
    id: page.id,
    code: code.trim() || t.untitled,
    title: rest.join(' - ').trim(),
    lessons: splitLessons({ id: page.id, url: `https://www.notion.so/${page.id}` }, blocks, childPages),
  }
}

/** `root` is only given by the sample notes and the tests. */
export async function listCourses(reader: NotionReader, root = ROOT): Promise<Block[]> {
  return (await reader.children(root)).map((raw) => compact(raw))
    .filter((b) => b.type === 'child_page' && !HIDDEN.includes(b.id))
}

export async function loadCourses(reader: NotionReader, root = ROOT): Promise<Course[]> {
  return withSlugs(await Promise.all((await listCourses(reader, root)).map((page) => readCourse(reader, page))))
}

export function withSlugs(courses: RawCourse[]): Course[] {
  const used = new Set<string>()
  return courses.map((course) => {
    const base = slugify(course.code)
    const slug = base && !used.has(base) ? base : course.id
    used.add(slug)
    return { ...course, slug }
  })
}

const CONFIG_ERRORS = new Set(['object_not_found', 'unauthorized', 'restricted_resource'])

export function failure(error: unknown): Content {
  const code = (error as { code?: string } | null)?.code ?? ''
  return { ok: false, reason: CONFIG_ERRORS.has(code) ? 'config' : 'unavailable' }
}

export async function readContent(reader: NotionReader | null): Promise<Content> {
  if (!reader) return { ok: false, reason: 'config' }
  try {
    return { ok: true, courses: await loadCourses(reader), stale: false }
  } catch (error) {
    return failure(error)
  }
}
