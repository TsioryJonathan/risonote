import { normalize } from '../text.ts'
import { inScope, type Passage } from './passages.ts'

/** Frequent English and French words, and words that describe the request rather than its subject. */
const STOP = new Set(
  ('a about all am an and any are as at be been but by can could did do does for from had has have he her his how i if in into is it its me my no not of on or our out she should so some '
    + 'than that the their them then there these they this those to too us was we were what when where which who why will with would you your '
    + 'ai alors au aucun aussi autre aux avec avoir c ca car ce cela ces cet cette comme comment d dans de des donc elle en entre est et etre fait faire faut il ils j je l la le les leur lui '
    + 'm ma mais mes moi mon n ne nos notre nous ou par pas peut peux plus pour pourquoi qu quand que quel quelle quelles quels qui quoi s sa sans se ses si son sont sur t ta te tes toi ton '
    + 'tous tout tu un une vos votre vous y '
    + 'course courses lesson lessons explain example examples difference summarise summarize give tell mean means cours lecon explique expliquer exemple exemples resume cite donne dire dit signifie').split(' '),
)

/** Words without plural, cut at seven letters so that « separate » meets « separation ». */
function tokens(text: string): string[] {
  return normalize(text).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 3 ? w.replace(/(?:s|x)$/, '') : w).slice(0, 7))
}

type Options = { course?: string; lessonId?: string; limit: number }

/** BM25 ranking. Titles count three times, and the open lesson always keeps most of the room. */
export function retrieve(query: string, passages: Passage[], { course, lessonId, limit }: Options): Passage[] {
  const pool = inScope(passages, { course })
  const docs = pool.map((p) => {
    const title = tokens(`${p.lesson} ${p.heading}`)
    const words = [...tokens(p.text), ...title, ...title, ...title]
    const counts = new Map<string, number>()
    for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1)
    return { p, counts, length: words.length }
  })
  const average = docs.reduce((sum, d) => sum + d.length, 0) / (docs.length || 1)
  const wanted = [...new Set(tokens(query))]
  const weights = wanted.map((w) => {
    const n = docs.filter((d) => d.counts.has(w)).length
    return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))
  })
  const ranked = docs
    .map(({ p, counts, length }) => {
      const score = wanted.reduce((sum, w, i) => {
        const tf = counts.get(w) ?? 0
        return sum + (weights[i] * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * length) / average))
      }, 0)
      return { p, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p)

  if (!lessonId) return ranked.slice(0, limit)
  // « What are the usual mistakes? » shares no word with the notes, so the rest of the lesson completes the search.
  const lesson = new Set([...ranked.filter((p) => p.lessonId === lessonId), ...inScope(pool, { lessonId })])
  const others = ranked.filter((p) => p.lessonId !== lessonId)
  const room = Math.max(Math.ceil(limit * 0.6), limit - others.length)
  return [...lesson].slice(0, room).concat(others).slice(0, limit)
}
