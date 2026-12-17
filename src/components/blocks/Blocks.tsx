import type { ReactNode } from 'react'
import { t } from '../../i18n.ts'
import { headingsOf, tone } from '../../lib/notion/look.ts'
import { isHidden } from '../../lib/notion/split.ts'
import type { Block, Text } from '../../lib/notion/types.ts'
import { CodeBlock } from './CodeBlock.tsx'
import { Media } from './Media.tsx'
import { Equation, RichText } from './RichText.tsx'
import { Tabs } from './Tabs.tsx'

const LISTS: Record<string, 'ul' | 'ol'> = { bulleted_list_item: 'ul', numbered_list_item: 'ol', to_do: 'ul' }
const NUMBERS: Record<string, string> = { letters: 'lower-alpha', roman: 'lower-roman' }

const string = (text: Text[]) => text.map((t) => t.text).join('')

/** `all` is the whole lesson, which the table of contents needs. */
type Props = { blocks: Block[]; pageUrl: string; all?: Block[] }
type OneProps = { block: Block; pageUrl: string; all: Block[] }

function groupLists(blocks: Block[]): Block[][] {
  const groups: Block[][] = []
  for (const block of blocks) {
    const last = groups.at(-1)
    if (last && block.type in LISTS && last[0].type === block.type && block.start === undefined) last.push(block)
    else groups.push([block])
  }
  return groups
}

export function Blocks({ blocks, pageUrl, all = blocks }: Props) {
  return groupLists(blocks.filter((block) => !isHidden(block))).map((group) => {
    const [first] = group
    const List = LISTS[first.type]
    if (!List) return <One key={first.id} block={first} pageUrl={pageUrl} all={all} />
    const numbers = NUMBERS[first.format ?? '']
    const from = List === 'ol' ? { start: first.start } : {}
    return (
      <List key={first.id} className={first.type === 'to_do' ? 'todo' : undefined} {...from} style={numbers ? { listStyleType: numbers } : undefined}>
        {group.map((item) => (
          <li key={item.id} className={tone(item.color)}>
            {item.type === 'to_do' && <span className={item.checked ? 'box on' : 'box'} role="img" aria-label={item.checked ? t.blocks.done : t.blocks.todo} />}
            <div><RichText text={item.text} /><Blocks blocks={item.children} pageUrl={pageUrl} all={all} /></div>
          </li>
        ))}
      </List>
    )
  })
}

function One({ block, pageUrl, all }: OneProps): ReactNode {
  const text = <RichText text={block.text} />
  const children = block.children.length > 0 && <Blocks blocks={block.children} pageUrl={pageUrl} all={all} />
  const color = tone(block.color)

  switch (block.type) {
    case 'heading_1':
    case 'heading_2':
    case 'heading_3':
    case 'heading_4': {
      const Heading = block.type === 'heading_4' ? 'h4' : block.type === 'heading_3' ? 'h3' : 'h2'
      const heading = <Heading id={block.id} className={color}>{text}</Heading>
      return block.toggleable ? <details className="fold"><summary>{heading}</summary>{children}</details> : <>{heading}{children}</>
    }
    case 'paragraph':
      if (!string(block.text).trim() && !children) return null
      return <><p className={color}>{text}</p>{children && <div className="inset">{children}</div>}</>
    case 'quote':
      return <blockquote className={color}>{text}{children}</blockquote>
    case 'callout':
      return <aside className={color ? `callout ${color}` : 'callout'}>{block.icon && <span aria-hidden="true">{block.icon}</span>}<div>{text}{children}</div></aside>
    case 'toggle':
      return <details className={color}><summary>{text}</summary>{children}</details>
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
    case 'link_to_page':
      return block.url ? <p><a className="link" href={block.url} target="_blank" rel="noreferrer">{t.blocks.linkedPage}</a></p> : null
    case 'table':
      return <Table block={block} />
    case 'image':
    case 'video':
    case 'audio':
    case 'pdf':
    case 'file':
    case 'bookmark':
    case 'embed':
    case 'link_preview':
      return <Media block={block} />
    case 'column_list': {
      const widths = block.children.map((column) => `minmax(0,${column.ratio ?? 1}fr)`).join(' ')
      return <div className="cols" style={{ gridTemplateColumns: widths }}>{children}</div>
    }
    case 'column':
      return <div>{children}</div>
    case 'tab':
      return (
        <Tabs tabs={block.children.map((tab, i) => ({
          id: tab.id,
          label: <>{tab.icon && `${tab.icon} `}{string(tab.text).trim() || t.blocks.tab(i + 1)}</>,
          panel: <Blocks blocks={tab.children} pageUrl={pageUrl} all={all} />,
        }))} />
      )
    case 'synced_block':
      return children
    case 'table_of_contents':
      return <Contents headings={headingsOf(all)} className={color} />
    case 'breadcrumb': // the page already has one
      return null
    default:
      return (
        <p className="soft">
          {t.blocks.onlyInNotion}{' '}<a className="link" href={pageUrl} target="_blank" rel="noreferrer">{t.blocks.open}</a>
        </p>
      )
  }
}

function Contents({ headings, className }: { headings: Block[]; className?: string }) {
  if (!headings.length) return null
  return (
    <nav className={className ? `contents ${className}` : 'contents'} aria-label={t.blocks.contents}>
      {headings.map((heading) => <a key={heading.id} className={`in-${heading.type}`} href={`#${heading.id}`}>{string(heading.text)}</a>)}
    </nav>
  )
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
            <tr key={i}>{row.map((cell, j) => (block.rowHeader && j === 0 ? <th key={j} scope="row"><RichText text={cell} /></th> : <td key={j}><RichText text={cell} /></td>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
