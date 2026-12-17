export type Text = {
  text: string
  bold?: true
  italic?: true
  strike?: true
  underline?: true
  code?: true
  math?: true
  href?: string
}

/** A Notion block reduced to what the site displays. */
export type Block = {
  id: string
  type: string
  text: Text[]
  children: Block[]
  checked?: boolean
  language?: string
  icon?: string
  cells?: Text[][]
  caption?: Text[]
  columnHeader?: boolean
}

export type Lesson = { id: string; title: string; url: string; blocks: Block[] }
export type Course = { id: string; slug: string; code: string; title: string; lessons: Lesson[] }
export type Content = { ok: true; courses: Course[]; stale: boolean } | { ok: false; reason: 'config' | 'unavailable' }

/** A block as the Notion API returns it. */
export type RawBlock = { id: string; type: string; has_children: boolean; [key: string]: unknown }

export interface NotionReader {
  children(id: string): Promise<RawBlock[]>
}
