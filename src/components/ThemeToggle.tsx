'use client'

import { useEffect, useState } from 'react'
import { t } from '../i18n.ts'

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
  return <button type="button" className="theme" onClick={toggle}>{dark ? t.theme.light : t.theme.dark}</button>
}
