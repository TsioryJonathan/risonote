const STEM = 'M15 10h14v44H15z'
const ARM = 'M15 34A24 24 0 0 1 39 10h10v14H39a10 10 0 0 0-10 10z'

/** An « r » printed in two passes: one ink draws the stem, the other the arm, and they overlap where they meet. */
export function Logo() {
  return (
    <svg className="logo" viewBox="13 8 38 48" aria-hidden="true">
      <clipPath id="logo-stem"><path d={STEM} /></clipPath>
      <path className="l1" d={STEM} />
      <path className="l2" d={ARM} />
      <path className="l3" d={ARM} clipPath="url(#logo-stem)" />
    </svg>
  )
}
