'use client'

import { useEffect, useState } from 'react'
import { t } from '../i18n.ts'
import { Icon } from './Icon.tsx'

export function ThemeToggle() {
  const [dark, setDark] = useState(false)
  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), [])

  function toggle() {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setDark(!dark)
    try {
      localStorage.setItem('rn-theme', next)
    } catch {
      // Blocked storage: the choice lasts until the page is closed.
    }
  }
  return <button type="button" className="theme" onClick={toggle} aria-label={dark ? t.theme.light : t.theme.dark} title={dark ? t.theme.light : t.theme.dark}><Icon name={dark ? 'sun' : 'moon'} /></button>
}
