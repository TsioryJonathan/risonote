import { isHidden } from '../notion/split.ts'
import type { Block, Course } from '../notion/types.ts'

export type Passage = { id: string; course: string; lessonId: string; lesson: string; href: string; heading: string; text: string }
export type Scope = { course?: string; lessonId?: string }

const LIMIT = 1200

const plain = (block: Block) => block.text.map((t) => t.text).join('').trim()

/** Cuts at lines, then at spaces, so that every piece fits. */
function cut(text: string, limit: number): string[] {
  const pieces: string[] = []
  let rest = text
  while (rest.length > limit) {
    const head = rest.slice(0, limit)
    const at = Math.max(head.lastIndexOf('\n'), head.lastIndexOf(' '))
    const end = at > limit / 3 ? at : limit
    pieces.push(rest.slice(0, end).trim())
    rest = rest.slice(end).trim()
  }
  return rest ? [...pieces, rest] : pieces
}

function toPieces(block: Block): string[] {
  if (isHidden(block)) return []
  const text = plain(block)
  const nested = () => block.children.flatMap(toPieces)
  switch (block.type) {
    case 'child_page':
    case 'child_database':
    case 'unreadable':
    case 'divider':
      return []
    case 'code': {
      const language = block.language ?? ''
      return cut(text, LIMIT - 40 - language.length).map((part) => `\`\`\`${language}\n${part}\n\`\`\``)
    }
    case 'table':
      return cut(block.children.map((row) => (row.cells ?? []).map((cell) => cell.map((t) => t.text).join('')).join(' | ')).join('\n'), LIMIT)
    case 'bulleted_list_item':
    case 'numbered_list_item':
    case 'to_do':
      return [...cut(`- ${text}`, LIMIT), ...nested()]
    default:
      return [...cut(text, LIMIT), ...nested()]
  }
}

export function passagesOf(courses: Course[]): Passage[] {
  return courses.flatMap((course) => course.lessons.flatMap((lesson) => {
    const found: Passage[] = []
    let heading = ''
    let text = ''
    const flush = () => {
      if (text) {
        found.push({
          id: `${lesson.id}-${found.length}`, course: course.code, lessonId: lesson.id, lesson: lesson.title,
          href: `/courses/${course.slug}/${lesson.id}`, heading, text,
        })
      }
      text = ''
    }
    const add = (block: Block) => {
      if (/^heading_[1-4]$/.test(block.type) && !isHidden(block)) {
        flush()
        heading = plain(block)
        block.children.forEach(add)
        return
      }
      for (const piece of toPieces(block)) {
        if (text && text.length + piece.length + 1 > LIMIT) flush()
        text = text ? `${text}\n${piece}` : piece
      }
    }
    lesson.blocks.forEach(add)
    flush()
    return found
  }))
}

export const inScope = (passages: Passage[], { course, lessonId }: Scope) =>
  passages.filter((p) => (!course || p.course === course) && (!lessonId || p.lessonId === lessonId))

const isDoubt = (passage: Passage) => /^(?:to (?:check|verify)|unsure|à vérifier)/i.test(passage.heading)

/** What the notes themselves mark as uncertain, in the same lessons. */
export const doubtsAbout = (all: Passage[], chosen: Passage[]) =>
  all.filter((p) => isDoubt(p) && chosen.some((c) => c.lessonId === p.lessonId)).map((p) => p.text).join('\n')

/** Random passages of a course or a lesson, in reading order, without the uncertain points. */
export function sample(passages: Passage[], scope: Scope, count: number): Passage[] {
  return inScope(passages, scope)
    .filter((passage) => !isDoubt(passage))
    .map((passage, order) => ({ passage, order, draw: Math.random() }))
    .sort((a, b) => a.draw - b.draw)
    .slice(0, count)
    .sort((a, b) => a.order - b.order)
    .map((x) => x.passage)
}
