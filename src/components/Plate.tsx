import type { ReactNode } from 'react'

/** Two-ink illustrations, given to the courses in order. The grain filter is declared once in the site layout. */
const SHAPES: { one: ReactNode; two: ReactNode }[] = [
  {
    one: <><rect x="40" y="40" width="120" height="120" /><rect x="200" y="180" width="120" height="120" /></>,
    two: (
      <>
        <circle cx="260" cy="100" r="60" /><circle cx="100" cy="240" r="60" />
        <rect x="150" y="90" width="60" height="20" /><rect x="90" y="150" width="20" height="40" /><rect x="250" y="150" width="20" height="40" />
      </>
    ),
  },
  {
    one: <circle cx="180" cy="170" r="130" />,
    two: <path d="M180 85a42 42 0 0 1 22 78l22 92h-88l22-92a42 42 0 0 1 22-78z" />,
  },
  { one: <circle cx="135" cy="170" r="105" />, two: <circle cx="230" cy="170" r="105" /> },
  { one: <circle cx="180" cy="120" r="95" />, two: <circle cx="180" cy="220" r="95" /> },
]

export function Plate({ index }: { index: number }) {
  const { one, two } = SHAPES[index % SHAPES.length]
  return (
    <svg className="plate" viewBox="0 0 360 340" aria-hidden="true">
      <g className="f1" filter="url(#grain)">{one}</g>
      <g className="f2" filter="url(#grain)" transform="translate(5 -4)">{two}</g>
    </svg>
  )
}

export function Grain() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" />
        <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.4" result="n" />
        <feComposite in="SourceGraphic" in2="n" operator="in" />
      </filter>
    </svg>
  )
}
