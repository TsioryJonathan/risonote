import katex from 'katex'
import type { ReactNode } from 'react'
import { safeHref } from '../../lib/code.ts'
import { tone } from '../../lib/notion/look.ts'
import type { Text } from '../../lib/notion/types.ts'

export function Equation({ source, block = false }: { source: string; block?: boolean }) {
  const html = katex.renderToString(source, { displayMode: block, throwOnError: false, output: 'htmlAndMathml' })
  return <span className={block ? 'equation' : undefined} dangerouslySetInnerHTML={{ __html: html }} />
}

function Piece({ piece }: { piece: Text }) {
  if (piece.math) return <Equation source={piece.text} />
  const lines = piece.text.split('\n')
  let node: ReactNode = lines.map((line, i) => (i ? [<br key={i} />, line] : line))
  if (piece.code) node = <code>{node}</code>
  if (piece.bold) node = <strong>{node}</strong>
  if (piece.italic) node = <em>{node}</em>
  if (piece.strike) node = <s>{node}</s>
  if (piece.underline) node = <u>{node}</u>
  if (piece.mention) node = <span className="mention">{node}</span>
  const color = tone(piece.color)
  if (color) node = color.startsWith('hl') ? <mark className={color}>{node}</mark> : <span className={color}>{node}</span>
  const href = piece.href && safeHref(piece.href)
  return href ? <a className="link" href={href} target="_blank" rel="noreferrer">{node}</a> : <>{node}</>
}

export function RichText({ text }: { text: Text[] }) {
  return text.map((piece, i) => <Piece key={i} piece={piece} />)
}
