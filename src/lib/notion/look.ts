import type { Block } from './types.ts'

const COLORS = new Set(['gray', 'brown', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'red'])

/** CSS classes for a Notion colour: « red » tints the text, « red_background » highlights it. */
export function tone(color?: string): string | undefined {
  const [, name, background] = /^([a-z]+?)(_background)?$/.exec(color ?? '') ?? []
  if (!COLORS.has(name)) return undefined
  return background ? `hl hl-${name}` : `ink-${name}`
}

/** Address of the player of a known video site. Any other address stays a link, because most sites refuse to be framed. */
export function playerUrl(address?: string): string | null {
  if (!address || !URL.canParse(address)) return null
  const url = new URL(address)
  if (url.protocol !== 'https:') return null
  const host = url.hostname.replace(/^(?:www|m)\./, '')
  const [first, second] = url.pathname.split('/').filter(Boolean)
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id = host === 'youtu.be' ? first : ['embed', 'shorts', 'live'].includes(first) ? second : url.searchParams.get('v')
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null
  }
  if (host === 'vimeo.com' && /^\d+$/.test(first ?? '')) return `https://player.vimeo.com/video/${first}?dnt=1`
  if (host === 'player.vimeo.com' && first === 'video' && /^\d+$/.test(second ?? '')) return `https://player.vimeo.com/video/${second}?dnt=1`
  if (host === 'loom.com' && (first === 'share' || first === 'embed') && /^[0-9a-f]{32}$/.test(second ?? '')) return `https://www.loom.com/embed/${second}`
  return null
}

export const isMediaFile = (address: string) => /\.(?:mp4|webm|ogv|mov|m4v)$/i.test(address.split(/[?#]/)[0])

/** Headings of a lesson, in order, wherever they are nested. */
export const headingsOf = (blocks: Block[]): Block[] =>
  blocks.flatMap((block) => [...(/^heading_\d$/.test(block.type) && block.text.some((t) => t.text.trim()) ? [block] : []), ...headingsOf(block.children)])
