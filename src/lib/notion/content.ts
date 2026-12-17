import 'server-only'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { notionClient, notionReader, usesDemoNotes } from './client.ts'
import { CACHE_SECONDS, ROOT } from './config.ts'
import { failure, listCourses, loadCourses, readCourse, withSlugs } from './load.ts'
import type { Block, Content } from './types.ts'

const SIZE_LIMIT = 2_000_000
const reader = cache(() => notionReader(notionClient()!))

// These throw on failure, so a failed refresh keeps serving the last good copy.
const cachedList = unstable_cache(
  async () => ({ at: Date.now(), pages: await listCourses(reader()) }),
  ['notion-list-v2'],
  { revalidate: CACHE_SECONDS },
)
/** One entry per course, because an entry over 2 MB would not be stored. */
const cachedCourse = unstable_cache(
  async (page: Block) => {
    const course = await readCourse(reader(), page)
    const size = Buffer.byteLength(JSON.stringify(course))
    if (size > SIZE_LIMIT * 0.8) console.error(`Course ${course.code} is close to the cache limit: ${size} bytes`)
    return { at: Date.now(), course }
  },
  ['notion-course-v2'],
  { revalidate: CACHE_SECONDS },
)

export const getContent = cache(async (): Promise<Content> => {
  if (usesDemoNotes()) {
    const { DEMO_ROOT, demoReader } = await import('./demo.ts')
    return { ok: true, courses: await loadCourses(demoReader, DEMO_ROOT), stale: false }
  }
  if (!process.env.NOTION_TOKEN || !ROOT) return { ok: false, reason: 'config' }
  try {
    const list = await cachedList()
    const courses = await Promise.all(list.pages.map((page) => cachedCourse(page)))
    const oldest = Math.min(list.at, ...courses.map((c) => c.at))
    return { ok: true, courses: withSlugs(courses.map((c) => c.course)), stale: Date.now() - oldest > CACHE_SECONDS * 1000 }
  } catch (error) {
    console.error('Reading Notion failed:', (error as { code?: string }).code ?? 'unknown')
    return failure(error)
  }
})
