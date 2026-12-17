const dashless = (id: string) => id.trim().replaceAll('-', '').toLowerCase()
const ids = (list: string | undefined) => (list ?? '').split(',').map(dashless).filter(Boolean)

/** The Notion page whose child pages are the courses. */
export const ROOT = dashless(process.env.NOTION_ROOT_PAGE_ID ?? '')

/** Pages and blocks that must never be shown. */
export const HIDDEN = ids(process.env.NOTION_HIDDEN_IDS)

/** Data source of the progress database, the only place the site writes to. Without it, progress stays on the device. */
export const PROGRESS_SOURCE = dashless(process.env.NOTION_PROGRESS_SOURCE_ID ?? '')

export const CACHE_SECONDS = 300
