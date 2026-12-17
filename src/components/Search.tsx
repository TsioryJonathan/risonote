'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n.ts'
import { search } from '../app/(site)/actions.ts'
import type { Hit } from '../lib/search.ts'
import { Icon } from './Icon.tsx'

export function Search() {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<Hit[] | 'error' | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const path = usePathname()

  useEffect(() => {
    setQuery('')
    setHits(null)
  }, [path])

  useEffect(() => {
    if (!query.trim()) {
      setHits(null)
      return
    }
    let current = true
    setHits(null)
    const timer = setTimeout(() => {
      search(query).then((found) => current && setHits(found ?? 'error'), () => current && setHits('error'))
    }, 200)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query])

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setHits(null)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [])

  return (
    <div className="find" ref={box} onKeyDown={(e) => e.key === 'Escape' && setHits(null)}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (Array.isArray(hits) && hits[0]) router.push(hits[0].href) }}>
        <Icon name="search" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search.label} aria-label={t.search.label} autoComplete="off" />
      </form>
      {hits && (
        <div className="hits">
          {hits === 'error' ? <p>{t.search.failed}</p> : hits.map((hit) => (
            <Link key={hit.href} href={hit.href} onClick={() => { setQuery(''); setHits(null) }}><strong>{hit.title}</strong> <span className="soft">{hit.course}</span></Link>
          ))}
          {hits.length === 0 && <p>{t.search.none}</p>}
        </div>
      )}
    </div>
  )
}
