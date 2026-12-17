import type { ReactNode } from 'react'
import { t } from '../../i18n.ts'
import { isHidden } from '../../lib/notion/split.ts'
import type { Block, Text } from '../../lib/notion/types.ts'
import { CodeBlock } from './CodeBlock.tsx'
import { Equation, RichText } from './RichText.tsx'

const LISTS: Record<string, 'ul' | 'ol'> = { bulleted_list_item: 'ul', numbered_list_item: 'ol', to_do: 'ul' }
const NOT_SHOWN = new Set(['table_of_contents', 'breadcrumb'])

const string = (text: Text[]) => text.map((t) => t.text).join('')

function groupLists(blocks: Block[]): Block[][] {
  const groups: Block[][] = []
  for (const block of blocks) {
    const last = groups.at(-1)
    if (last && block.type in LISTS && last[0].type === block.type) last.push(block)
    else groups.push([block])
  }
  return groups
}

export function Blocks({ blocks, pageUrl }: { blocks: Block[]; pageUrl: string }) {
  return groupLists(blocks).map((group) => {
    const [first] = group
    const List = LISTS[first.type]
    if (!List) return <One key={first.id} block={first} pageUrl={pageUrl} />
    return (
      <List key={first.id} className={first.type === 'to_do' ? 'todo' : undefined}>
        {group.map((item) => (
          <li key={item.id}>
            {item.type === 'to_do' && <span className={item.checked ? 'box on' : 'box'} role="img" aria-label={item.checked ? t.blocks.done : t.blocks.todo} />}
            <div><RichText text={item.text} /><Blocks blocks={item.children} pageUrl={pageUrl} /></div>
          </li>
        ))}
      </List>
    )
  })
}

function One({ block, pageUrl }: { block: Block; pageUrl: string }): ReactNode {
  const text = <RichText text={block.text} />
  const children = block.children.length > 0 && <Blocks blocks={block.children} pageUrl={pageUrl} />
  if (isHidden(block) || NOT_SHOWN.has(block.type)) return null

  switch (block.type) {
    case 'heading_1':
    case 'heading_2':
      return <><h2>{text}</h2>{children}</>
    case 'heading_3':
      return <><h3>{text}</h3>{children}</>
    case 'heading_4':
      return <><h4>{text}</h4>{children}</>
    case 'paragraph':
      return string(block.text).trim() || children ? <><p>{text}</p>{children}</> : null
    case 'quote':
      return <blockquote>{text}{children}</blockquote>
    case 'callout':
      return <aside className="callout">{block.icon && <span aria-hidden="true">{block.icon}</span>}<div>{text}{children}</div></aside>
    case 'toggle':
      return <details><summary>{text}</summary>{children}</details>
    case 'divider':
      return <hr />
    case 'equation':
      return <Equation source={string(block.text)} block />
    case 'code':
      return (
        <>
          <CodeBlock source={string(block.text)} language={block.language ?? 'text'} />
          {block.caption && <p className="cap"><RichText text={block.caption} /></p>}
        </>
      )
    case 'child_page':
    case 'child_database':
      return <p><a className="link" href={`https://www.notion.so/${block.id}`} target="_blank" rel="noreferrer">{t.blocks.openPage(string(block.text) || t.untitled)}</a></p>
    case 'table':
      return <Table block={block} />
    case 'image':
      return (
        <figure>
          {/* The address goes through the site because Notion links expire. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/image/${block.id}`} alt={string(block.text)} loading="lazy" />
          {block.text.length > 0 && <figcaption>{text}</figcaption>}
        </figure>
      )
    case 'column_list':
    case 'column':
    case 'synced_block':
      return children
    default:
      return (
        <p className="soft">
          {t.blocks.onlyInNotion}{' '}<a className="link" href={pageUrl} target="_blank" rel="noreferrer">{t.blocks.open}</a>
        </p>
      )
  }
}

function Table({ block }: { block: Block }) {
  const rows = block.children.map((row) => row.cells ?? [])
  const head = block.columnHeader ? rows[0] : null
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label={t.blocks.table}>
      <table>
        {head && <thead><tr>{head.map((cell, i) => <th key={i} scope="col"><RichText text={cell} /></th>)}</tr></thead>}
        <tbody>
          {rows.slice(head ? 1 : 0).map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j}><RichText text={cell} /></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
