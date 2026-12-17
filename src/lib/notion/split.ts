import { t } from '../../i18n.ts'
import { HIDDEN } from './config.ts'
import type { Block, Lesson } from './types.ts'

/** Blocks that only count through their text or their children. Any other type is content. */
const CONTAINERS = new Set([
  'paragraph', 'heading_1', 'heading_2', 'heading_3', 'heading_4', 'bulleted_list_item', 'numbered_list_item', 'to_do',
  'quote', 'callout', 'toggle', 'code', 'equation', 'column_list', 'column', 'synced_block', 'tab',
  'divider', 'table_of_contents', 'breadcrumb',
])

export const isHidden = (block: Block) => HIDDEN.includes(block.id)

export function plainText(block: Block): string {
  const own = block.text.map((t) => t.text).join('')
  const cells = (block.cells ?? []).map((cell) => cell.map((t) => t.text).join('')).join(' ')
  return [own, cells, ...block.children.map(plainText)].filter(Boolean).join(' ')
}

const hasContent = (block: Block): boolean =>
  !isHidden(block) && (!CONTAINERS.has(block.type) || block.text.some((t) => t.text.trim()) || block.children.some(hasContent))

function titleOf(heading: Block): string {
  const text = heading.text.map((t) => t.text).join('').trim()
  return /^\d{2}\/\d{2}\/\d{4}$/.test(text) ? t.session(text) : text
}

/** One lesson per level-1 heading and per child page, in the order of the page. */
export function splitLessons(page: { id: string; url: string }, blocks: Block[], childPages: Map<string, Block[]> = new Map()): Lesson[] {
  const lessons: Lesson[] = []
  let section: Lesson = { id: page.id, title: t.introduction, url: page.url, blocks: [] }
  lessons.push(section)

  for (const block of blocks) {
    if (block.type === 'child_page') {
      if (isHidden(block)) continue
      const title = block.text.map((t) => t.text).join('').trim() || t.untitled
      lessons.push({ id: block.id, title, url: `https://www.notion.so/${block.id}`, blocks: childPages.get(block.id) ?? [] })
    } else if (block.type === 'heading_1') {
      section = { id: block.id, title: titleOf(block) || t.untitled, url: `${page.url}#${block.id}`, blocks: [...block.children] }
      lessons.push(section)
    } else {
      section.blocks.push(block)
    }
  }
  return lessons.filter((lesson) => lesson.blocks.some(hasContent))
}
