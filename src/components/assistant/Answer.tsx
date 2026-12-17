'use client'

import Link from 'next/link'
import { createContext, useContext } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { t } from '../../i18n.ts'
import type { Source } from '../../lib/assistant/events.ts'
import { splitOutside } from '../../lib/assistant/outside.ts'

/** In the bubble, a source opens in the page and the conversation stays. On its own page, it opens a new tab. */
export const SourceLinks = createContext<{ target?: '_blank'; onClick?: () => void }>({ target: '_blank' })

type Node = { type: string; value?: string; url?: string; children?: Node[] }

/** Turns « [2] » into a link, in text only: code such as « tab[1] » is left alone. */
function citations(count: number) {
  const visit = (node: Node) => {
    if (!node.children || node.type === 'link') return
    node.children = node.children.flatMap((child) => {
      if (child.type !== 'text') {
        visit(child)
        return [child]
      }
      return (child.value ?? '').split(/(\[\d{1,2}\])/).filter(Boolean).map((part): Node => {
        const n = Number(/^\[(\d{1,2})\]$/.exec(part)?.[1])
        return n >= 1 && n <= count ? { type: 'link', url: `#source-${n}`, children: [{ type: 'text', value: String(n) }] } : { type: 'text', value: part }
      })
    })
  }
  return () => (tree: unknown) => visit(tree as Node)
}

function Part({ text, sources }: { text: string; sources: Source[] }) {
  const link = useContext(SourceLinks)
  return (
    <Markdown
      remarkPlugins={[remarkGfm, citations(sources.length)]}
      disallowedElements={['img']}
      components={{
        // Only links to the passages really provided are kept. Any other address is shown as plain text.
        a: ({ href, children }) => {
          const source = sources[Number(/^#source-(\d+)$/.exec(href ?? '')?.[1]) - 1]
          return source ? <Link className="cite" href={source.href} {...link} title={`${source.course}, ${source.lesson}`}>{children}</Link> : <>{children}</>
        },
        table: ({ children }) => <div className="scroll"><table>{children}</table></div>,
      }}
    >
      {text}
    </Markdown>
  )
}

/** The notes part first, then, under a clear label, what comes from elsewhere. */
export function Answer({ text, sources }: { text: string; sources: Source[] }) {
  const link = useContext(SourceLinks)
  const { inside, outside } = splitOutside(text)
  const cited = sources.map((source, i) => ({ source, n: i + 1 })).filter(({ n }) => inside.includes(`[${n}]`))
  return (
    <div className="answer">
      {inside && <Part text={inside} sources={sources} />}
      {outside && <div className="outside"><strong>{t.assistant.outside}</strong><Part text={outside} sources={[]} /></div>}
      {cited.length > 0 && (
        <ul className="sources" aria-label={t.assistant.sources}>
          {cited.map(({ source, n }) => (
            <li key={n}><Link href={source.href} {...link}><b>{n}</b> {source.course} · {[source.lesson, source.heading].filter(Boolean).join(' · ')}</Link></li>
          ))}
        </ul>
      )}
    </div>
  )
}
