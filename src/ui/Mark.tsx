const FACES = [
  'M64.00 25.79L90.34 41.00L64.00 56.21L37.66 41.00Z',
  'M30.91 52.69L57.25 67.90L57.25 98.31L30.91 83.10Z',
  'M70.75 67.90L97.09 52.69L97.09 63.78L70.75 78.99Z',
]

export function Mark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="24 18 80 88" className={className} fill="currentColor" stroke="currentColor" strokeWidth="7" strokeLinejoin="round" aria-hidden="true">
      {FACES.map((d) => <path key={d} d={d} />)}
    </svg>
  )
}
