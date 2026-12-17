import { t } from '../../i18n.ts'
import { splitBeforeAfter } from '../../lib/code.ts'
import { highlight } from '../../lib/highlight.ts'
import { CodeTabs } from './CodeTabs.tsx'

const NAMES: Record<string, string> = { java: 'Java', typescript: 'TypeScript', javascript: 'JavaScript', python: 'Python', php: 'PHP', sql: 'SQL', bash: t.code.terminal, shell: t.code.terminal }

export async function CodeBlock({ source, language }: { source: string; language: string }) {
  const pair = splitBeforeAfter(source)
  const versions = pair
    ? [{ label: t.code.before, source: pair.before }, { label: t.code.after, source: pair.after }]
    : [{ label: 'Code', source }]
  const html = await Promise.all(versions.map((v) => highlight(v.source, language)))
  return (
    <CodeTabs
      versions={versions.map((v, i) => ({ ...v, html: html[i] }))}
      language={NAMES[language] ?? (language === 'plain text' ? t.code.text : language)}
    />
  )
}
