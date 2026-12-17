'use client'

import { useEffect, useRef } from 'react'
import { useProgress } from './ProgressProvider.tsx'

/** Sits at the end of a lesson: remembers it as the last one opened, and as read once its end is seen. */
export function ReadMarker({ lessonId }: { lessonId: string }) {
  const { ready, set } = useProgress()
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ready) return
    set('last', lessonId)
    const observer = new IntersectionObserver((seen) => {
      if (seen.some((entry) => entry.isIntersecting)) set(`l:${lessonId}`, 'read')
    })
    if (end.current) observer.observe(end.current)
    return () => observer.disconnect()
  }, [ready, set, lessonId])

  return <div ref={end} />
}
