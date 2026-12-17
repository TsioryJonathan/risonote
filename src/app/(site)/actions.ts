'use server'

import { requireSession } from '../../lib/guard.ts'
import { getContent } from '../../lib/notion/content.ts'
import { searchLessons, type Hit } from '../../lib/search.ts'

/** null means the notes could not be read. */
export async function search(query: string): Promise<Hit[] | null> {
  await requireSession()
  const content = await getContent()
  if (!content.ok) return null
  return typeof query === 'string' ? searchLessons(content.courses, query.slice(0, 100)) : []
}
