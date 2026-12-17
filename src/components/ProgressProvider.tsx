'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n.ts'
import { MAX_BATCH, mergeEntries, parseLocal, settle, type Entry } from '../lib/progress.ts'

type Progress = {
  ready: boolean
  get(key: string): string | undefined
  set(key: string, value: string): void
}

const Context = createContext<Progress | null>(null)
const ALL = 'rn-progress'
const UNSENT = 'rn-unsent'

function load(name: string): Entry[] {
  try {
    return parseLocal(localStorage.getItem(name))
  } catch {
    return []
  }
}
function store(name: string, entries: Entry[]) {
  try {
    localStorage.setItem(name, JSON.stringify(entries))
  } catch {
    // Storage is blocked or full: progress still lives in memory and in Notion.
  }
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const all = useRef<Entry[]>([])
  const unsent = useRef<Entry[]>([])
  const syncing = useRef(false)
  const again = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  /** Merges with the stored copy first, because another tab may have written to it. */
  const publish = useCallback((sent?: Entry[], saved?: Entry[]) => {
    const next = settle({
      known: mergeEntries(load(ALL), all.current),
      unsent: mergeEntries(load(UNSENT), unsent.current),
      sent,
      saved,
    })
    all.current = next.known
    unsent.current = next.unsent
    store(ALL, next.known)
    store(UNSENT, next.unsent)
    setEntries(next.known)
  }, [])

  const sync = useCallback(async () => {
    if (syncing.current) {
      again.current = true
      return
    }
    syncing.current = true
    try {
      do {
        again.current = false
        const batch = unsent.current.slice(0, MAX_BATCH)
        const response = await fetch('/api/progress', batch.length
          ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entries: batch, now: Date.now() }) }
          : { cache: 'no-store' })
        if (response.status === 401) {
          location.assign('/login')
          return
        }
        if (!response.ok) throw new Error(String(response.status))
        const saved = ((await response.json()) as { entries: Entry[] }).entries
        publish(batch, saved)
      } while (again.current || unsent.current.length > 0)
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      syncing.current = false
    }
  }, [publish])

  useEffect(() => {
    publish()
    setReady(true)
    void sync()
    const back = () => {
      if (document.visibilityState === 'visible') void sync()
    }
    const otherTab = (event: StorageEvent) => {
      if (event.key !== ALL && event.key !== UNSENT) return
      all.current = load(ALL)
      unsent.current = load(UNSENT)
      setEntries(all.current)
    }
    document.addEventListener('visibilitychange', back)
    addEventListener('storage', otherTab)
    addEventListener('online', back)
    return () => {
      document.removeEventListener('visibilitychange', back)
      removeEventListener('online', back)
      removeEventListener('storage', otherTab)
      clearTimeout(timer.current)
    }
  }, [publish, sync])

  const set = useCallback((key: string, value: string) => {
    const known = all.current.find((e) => e.key === key)
    if (known?.value === value && key.startsWith('l:')) return
    // Always newer than what is known, even if another device's clock is ahead.
    const entry = { key, value, at: Math.max(Date.now(), (known?.at ?? 0) + 1) }
    unsent.current = mergeEntries(unsent.current, [entry])
    publish()
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void sync(), 1000)
  }, [publish, sync])

  const value = useMemo<Progress>(() => {
    const values = new Map(entries.map((e) => [e.key, e.value]))
    return { ready, get: (key) => values.get(key), set }
  }, [entries, ready, set])

  return (
    <Context value={value}>
      {children}
      <div role="status">
        {failed && (
          <div className="sync">
            <span>{t.sync.failed}</span>
            <button type="button" onClick={() => void sync()}>{t.retry}</button>
          </div>
        )}
      </div>
    </Context>
  )
}

export function useProgress(): Progress {
  const progress = useContext(Context)
  if (!progress) throw new Error('useProgress needs ProgressProvider')
  return progress
}
