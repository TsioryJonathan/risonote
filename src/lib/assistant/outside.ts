/** The line the assistant writes before anything that does not come from the notes. */
export const OUTSIDE = '[OUTSIDE COURSE]'

/** Splits an answer at the marker. While it is being written, a half-arrived marker is left out. */
export function splitOutside(text: string): { inside: string; outside: string } {
  const clean = (part: string) => {
    const open = part.lastIndexOf('[')
    const whole = part.replaceAll(OUTSIDE, '')
    return (open >= 0 && OUTSIDE.startsWith(part.slice(open)) && part.length - open > 1 ? part.slice(0, open) : whole).trim()
  }
  const at = text.indexOf(OUTSIDE)
  return at < 0 ? { inside: clean(text), outside: '' } : { inside: clean(text.slice(0, at)), outside: clean(text.slice(at + OUTSIDE.length)) }
}
