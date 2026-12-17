import { t } from '../../i18n.ts'
import { safeHref } from '../../lib/code.ts'
import { isMediaFile, playerUrl } from '../../lib/notion/look.ts'
import type { Block } from '../../lib/notion/types.ts'
import { Icon } from '../Icon.tsx'
import { RichText } from './RichText.tsx'

const string = (block: Block) => block.text.map((t) => t.text).join('').trim()
const hostOf = (address: string) => (URL.canParse(address) ? new URL(address).hostname.replace(/^www\./, '') : address)

/** Files kept by Notion go through the site, because their links expire. */
const sourceOf = (block: Block) => (block.url ? safeHref(block.url) : `/api/file/${block.id}`)

/** Images, videos, sounds, files and links to other sites. */
export function Media({ block }: { block: Block }) {
  const source = sourceOf(block)
  const caption = block.text.length > 0 && <figcaption><RichText text={block.text} /></figcaption>
  if (!source) return null

  if (block.type === 'image') {
    return (
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/file/${block.id}`} alt={string(block)} loading="lazy" />
        {caption}
      </figure>
    )
  }
  if (block.type === 'audio') return <figure><audio controls preload="none" src={source} />{caption}</figure>

  const player = playerUrl(block.url)
  if (player) {
    return (
      <figure>
        {/* YouTube refuses to play when it does not know which site is asking. */}
        <iframe className="player" src={player} title={string(block) || t.blocks.video} loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />
        {caption}
      </figure>
    )
  }
  if (block.type === 'video' && (!block.url || isMediaFile(block.url))) return <figure><video controls preload="metadata" src={source} />{caption}</figure>

  const name = block.name || string(block) || (block.url ? hostOf(block.url) : t.blocks.file)
  const about = [block.type === 'pdf' && 'PDF', block.url && hostOf(block.url)].filter((x) => x && x !== name).join(' · ')
  return (
    <a className="card" href={source} target="_blank" rel="noreferrer">
      <Icon name={block.url ? 'link' : 'file'} />
      <b>{name}</b>
      {block.name && string(block) && <span>{string(block)}</span>}
      {about && <span className="soft">{about}</span>}
    </a>
  )
}
