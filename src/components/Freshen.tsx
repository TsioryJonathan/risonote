'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

/** The first visit after a while shows the saved notes while Notion is read again: this then brings the new ones. */
export function Freshen({ stale }: { stale: boolean }) {
  const router = useRouter()
  const tries = useRef(0)
  useEffect(() => {
    if (!stale) return
    const timer = setInterval(() => {
      if (++tries.current > 3) clearInterval(timer)
      else router.refresh()
    }, 5000)
    return () => clearInterval(timer)
  }, [stale, router])
  return null
}
