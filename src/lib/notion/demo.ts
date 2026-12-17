/** Sample notes shaped like the Notion API answers. Used by the demo mode (DEMO_NOTES=1) and by the tests. */
import { HIDDEN } from './config.ts'
import { compact } from './load.ts'
import type { Block, NotionReader, RawBlock } from './types.ts'

export const DEMO_ROOT = 'd'.repeat(32)

let count = 0
const nextId = () => (++count).toString(16).padStart(32, '0')

const rich = (text: string, style: object = {}, href: string | null = null) => ({
  type: 'text',
  plain_text: text,
  href,
  annotations: { bold: false, italic: false, strikethrough: false, underline: false, code: false, color: 'default', ...style },
})

const tree = new Map<string, RawBlock[]>()

export function raw(type: string, data: object = {}, children: RawBlock[] = [], id = nextId()): RawBlock {
  if (children.length) tree.set(id, children)
  return { id, type, has_children: children.length > 0, [type]: data }
}
export const text = (type: string, value: string, data: object = {}, children: RawBlock[] = []) =>
  raw(type, { rich_text: value ? [rich(value)] : [], ...data }, children)
export const h1 = (value: string) => text('heading_1', value)
export const p = (value: string) => text('paragraph', value)
export const toBlock = (block: RawBlock): Block => compact(block)

const h2 = (value: string) => text('heading_2', value)
const li = (value: string, children: RawBlock[] = []) => text('bulleted_list_item', value, {}, children)
const child = (id: string, title: string, children: RawBlock[]) => raw('child_page', { title }, children, id)
const row = (...cells: string[]) => raw('table_row', { cells: cells.map((c) => [rich(c)]) })

const everyBlock = [
  h2('Say what you mean'),
  raw('paragraph', { rich_text: [rich('A clear name '), rich('saves the reader', { bold: true }), rich(' from guessing what '), rich('n', { code: true }), rich(' means. Even '), rich('<b>tags</b> stay text. '), rich('See an example', {}, 'https://example.com'), rich('.'), rich(' Unsafe link', {}, 'javascript:alert(1)')] }),
  li('Readable'),
  li('Testable', [li('Without a database')]),
  text('numbered_list_item', 'Write a test'),
  text('numbered_list_item', 'Change one thing'),
  text('to_do', 'Read it again tomorrow', { checked: true }),
  text('quote', 'Code is read far more often than it is written.'),
  text('callout', 'A good name does not fix a bug, but it makes the bug visible.', { icon: { type: 'emoji', emoji: '📌' } }),
  text('code', '// Before\ndouble n = r / m * 20;\n\n// After\ndouble gradeOutOf20 = points / maxPoints * 20;', { language: 'java' }),
  h2('Compare'),
  raw('table', { has_column_header: true }, [row('Before', 'After'), row('d', 'daysLate'), row('check()', 'isLate()')]),
  raw('equation', { expression: '\\text{grade} = \\frac{\\text{points}}{\\text{max}} \\times 20' }),
  text('code', 'SELECT title FROM lesson;', { language: 'sql' }),
  raw('divider'),
  text('toggle', 'A detail to open', {}, [p('Toggles work too.')]),
  raw('unsupported'),
]

const column = (ratio: number, ...children: RawBlock[]) => raw('column', { width_ratio: ratio }, children)
const tab = (title: string, ...children: RawBlock[]) => text('paragraph', title, {}, children)

const everyFormat = [
  raw('table_of_contents', { color: 'default' }),
  h2('Text'),
  raw('paragraph', { rich_text: [
    rich('Underlined', { underline: true }), rich(', '), rich('struck out', { strikethrough: true }), rich(', '), rich('in red', { color: 'red' }), rich(', '),
    rich('highlighted in yellow', { color: 'yellow_background' }), rich(' or '), rich('in green', { color: 'green_background', bold: true }), rich('. Due on '),
    { ...rich('2026-12-17'), type: 'mention', mention: { type: 'date', date: { start: '2026-12-17', end: null } } }, rich('.'),
  ] }),
  text('paragraph', 'A whole paragraph can have a background.', { color: 'blue_background' }),
  text('callout', 'So can a callout.', { icon: { type: 'emoji', emoji: '💡' }, color: 'purple_background' }),
  h2('Lists'),
  text('numbered_list_item', 'This list starts at three', { list_start_index: 3, list_format: 'letters' }),
  text('numbered_list_item', 'and uses letters.'),
  h2('Layout'),
  raw('column_list', {}, [column(0.6, text('heading_3', 'Wide column'), p('It takes more room.')), column(0.4, text('heading_3', 'Narrow column'), p('It sits next to it.'))]),
  raw('tab', {}, [tab('Question', p('What does a tab hide?')), tab('Answer', p('Whatever you would rather look for first.'))]),
  text('heading_3', 'A heading that folds', { is_toggleable: true }, [p('Handy for an answer you want to guess.')]),
  raw('table', { has_column_header: true, has_row_header: true }, [row('', 'Text', 'Block'), row('Colour', 'yes', 'yes'), row('Highlight', 'yes', 'yes')]),
  h2('Links'),
  raw('bookmark', { url: 'https://example.com/guide', caption: [rich('A saved link')] }),
]

/** Present only when an ID is hidden, so that the tests can check it never shows. */
const privatePages = () => (HIDDEN[0] ? [child(HIDDEN[0], 'Private page', [p('SECRET')])] : [])

tree.set(DEMO_ROOT, [
  p('My courses'),
  child('a'.repeat(32), 'ART1 - Risograph printing', [
    h1('ART1'), h1('What it is'),
    raw('paragraph', { rich_text: [rich('A risograph prints '), rich('one ink at a time', { bold: true }), rich(' from a stencil wrapped around a drum. It sits between a photocopier and a screen print.')] }),
    text('callout', 'Think of it as a photocopier that only knows one colour at a time.', { icon: { type: 'emoji', emoji: '💡' }, color: 'orange_background' }),
    h2('Why it looks alive'),
    raw('bulleted_list_item', { rich_text: [rich('Each colour is a separate pass, so layers '), rich('never line up perfectly', { color: 'yellow_background' }), rich('.')] }),
    raw('bulleted_list_item', { rich_text: [rich('Inks are translucent: two of them make a '), rich('third colour', { color: 'green' }), rich(' where they overlap.')] }),
    h2('Riso or screen print?'),
    raw('table', { has_column_header: true, has_row_header: true }, [row('', 'Risograph', 'Screen print'), row('Speed', 'A page every second', 'One pull at a time'), row('Look', 'Grainy, a bit off', 'Flat and dense')]),
    h2('To check'),
    p('Does the ink need a night to dry?'),
    h1('Preparing a file'),
    p('Make one greyscale image per ink. Black means full ink, grey means a lighter screen.'),
    text('numbered_list_item', 'Split the picture into one layer per ink.'),
    text('numbered_list_item', 'Turn each layer into shades of grey.'),
    text('numbered_list_item', 'Print a test before the whole pile.'),
    ...privatePages(),
  ]),
  child('b'.repeat(32), 'CS1 · Writing clear code', [
    p('Two short lessons about code that others can read.'),
    child('b1'.repeat(16), '1. Naming', everyBlock),
    child('b2'.repeat(16), '2. Small functions', [p('A function should do one thing, at one level of detail.')]),
    child('b3'.repeat(16), '3. Every format', everyFormat),
  ]),
  child('c'.repeat(32), 'MEM1 · How to remember', [
    h1('Testing yourself'), p('Trying to recall an idea fixes it better than reading it again, even when the answer is wrong at first.'),
    h1('05/10/2026'), h2('Spacing'), p('Several short sessions spread over days beat one long session.'),
  ]),
  raw('child_database', { title: 'Progress' }),
])

export const demoReader: NotionReader = { children: async (id) => tree.get(id) ?? [] }
