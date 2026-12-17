'use client'

import { useState } from 'react'
import { t } from '../../i18n.ts'
import { Icon } from '../Icon.tsx'

type Version = { label: string; source: string; html: string }

export function CodeTabs({ versions, language }: { versions: Version[]; language: string }) {
  const [current, setCurrent] = useState(0)
  const [copied, setCopied] = useState(t.code.copy)
  const version = versions[current]

  async function copy() {
    try {
      await navigator.clipboard.writeText(version.source)
      setCopied(t.code.copied)
    } catch {
      setCopied(t.code.refused)
    }
    setTimeout(() => setCopied(t.code.copy), 2000)
  }

  return (
    <div className="code">
      <div className="ctop">
        {versions.length > 1 && versions.map((v, i) => (
          <button key={v.label} type="button" className="tab" aria-pressed={i === current} onClick={() => setCurrent(i)}>
            {v.label}
          </button>
        ))}
        <span className="lang soft">{language}</span>
        <button type="button" className="copy" onClick={copy}><Icon name={copied === t.code.copied ? 'check' : 'copy'} />{copied}</button>
      </div>
      <div className="source" tabIndex={0} role="region" aria-label={t.code.label(language)} dangerouslySetInnerHTML={{ __html: version.html }} />
    </div>
  )
}
