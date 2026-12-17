const BEFORE = /^\s*(?:\/\/|#|--)\s*(?:before|bad|avant|à éviter|mauvais)(?![\p{L}])/iu
const AFTER = /^\s*(?:\/\/|#|--)\s*(?:after|better|good|après|mieux)(?![\p{L}])/iu

/** Splits « // Before … // After … » (or « // Avant … // Après … ») examples, so they can be shown as two tabs. */
export function splitBeforeAfter(source: string): { before: string; after: string } | null {
  const lines = source.trim().split('\n')
  if (!BEFORE.test(lines[0])) return null
  const at = lines.findIndex((line) => AFTER.test(line))
  if (at < 1) return null
  return { before: lines.slice(0, at).join('\n').trim(), after: lines.slice(at).join('\n').trim() }
}

export function safeHref(href: string): string | undefined {
  if (/^\/[0-9a-f]/i.test(href)) return `https://www.notion.so${href}`
  return /^(https?:\/\/|mailto:)/i.test(href) ? href : undefined
}
