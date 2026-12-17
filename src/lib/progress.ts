/** key "q:<question>" → ok | ko, "l:<lesson>" → read, "e:<exam>" → last mark out of 20, "last" → lesson id. */
export type Entry = { key: string; value: string; at: number }

export const MAX_BATCH = 20

function valid(input: unknown): input is Entry {
  const { key, value, at } = (input ?? {}) as Partial<Entry>
  if (typeof key !== 'string' || typeof value !== 'string' || typeof at !== 'number' || !Number.isFinite(at) || at < 0) return false
  if (key.startsWith('q:ai-')) return false // questions written by the assistant never count
  if (/^q:[\w-]{1,64}$/.test(key)) return value === 'ok' || value === 'ko'
  if (/^l:[0-9a-f]{32}$/.test(key)) return value === 'read'
  if (/^e:[\w-]{1,64}$/.test(key)) return /^(20|1?\d(\.5)?)$/.test(value)
  return key === 'last' && /^[0-9a-f]{32}$/.test(value)
}

export function mergeEntries(a: Entry[], b: Entry[]): Entry[] {
  const latest = new Map<string, Entry>()
  for (const entry of [...a, ...b]) {
    const known = latest.get(entry.key)
    if (!known || entry.at > known.at) latest.set(entry.key, entry)
  }
  return [...latest.values()]
}

export function parseLocal(raw: string | null): Entry[] {
  try {
    const data: unknown = JSON.parse(raw ?? '')
    return Array.isArray(data) ? data.filter(valid) : []
  } catch {
    return []
  }
}

/**
 * Returns null when the input cannot be trusted. `deviceNow` is the device clock when sending:
 * the difference with the server clock moves every date to server time.
 */
export function sanitize(input: unknown, now: number, deviceNow?: unknown): Entry[] | null {
  if (!Array.isArray(input) || input.length > MAX_BATCH || !input.every(valid)) return null
  const shift = typeof deviceNow === 'number' && Number.isFinite(deviceNow) ? now - deviceNow : 0
  return input.map(({ key, value, at }) => ({ key, value, at: Math.max(0, Math.min(at + shift, now)) }))
}

type Local = { known: Entry[]; unsent: Entry[]; sent?: Entry[]; saved?: Entry[] }

/** The device copy after a change, or after the server answered `saved` to the batch `sent`. */
export function settle({ known, unsent, sent = [], saved = [] }: Local): { known: Entry[]; unsent: Entry[] } {
  const waiting = mergeEntries(unsent, []).filter((e) => !sent.some((s) => s.key === e.key && s.at === e.at))
  const newer = new Set(waiting.map((e) => e.key))
  const confirmed = new Set(saved.map((e) => e.key))
  return {
    known: mergeEntries([
      ...saved.filter((e) => !newer.has(e.key)),
      ...known.filter((e) => !newer.has(e.key) && !confirmed.has(e.key)),
      ...waiting,
    ], []),
    unsent: waiting,
  }
}

export const isEntry = valid
