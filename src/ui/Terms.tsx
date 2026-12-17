import { useId, useRef } from 'react'
import { TERMS, type Term } from '../features/glossary/terms'

function TermButton({ word, term }: { word: string; term: Term }) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const place = (e: React.ToggleEvent<HTMLDivElement>) => {
    const pop = e.currentTarget
    if (e.newState !== 'open' || !button.current) return
    const r = button.current.getBoundingClientRect()
    const below = r.bottom + 6 + pop.offsetHeight < window.innerHeight
    pop.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - pop.offsetWidth - 8))}px`
    pop.style.top = `${below ? r.bottom + 6 : r.top - 6 - pop.offsetHeight}px`
  }
  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        onClick={(e) => e.detail > 0 && e.currentTarget.blur()}
        className="cursor-help underline decoration-dotted decoration-from-font underline-offset-4 hover:decoration-solid"
      >
        {word}
      </button>
      <span
        id={id}
        popover="auto"
        onToggle={place as never}
        className="fixed inset-auto m-0 w-64 rounded-md border border-border bg-surface p-3 text-left text-[13px] font-normal leading-snug text-text shadow-[0_6px_20px_-8px_rgb(0_0_0/0.3)]"
      >
        <span className="mb-1 block font-semibold">{term.term}</span>
        {term.def}
      </span>
    </>
  )
}

/** Teks dengan istilah glosarium yang bisa diklik. Tiap istilah ditandai sekali saja. */
export function WithTerms({ text }: { text: string }) {
  const hits: { start: number; end: number; term: Term }[] = []
  for (const term of TERMS) {
    const m = term.match?.exec(text)
    if (m && !hits.some((h) => m.index < h.end && m.index + m[0].length > h.start)) hits.push({ start: m.index, end: m.index + m[0].length, term })
  }
  hits.sort((a, b) => a.start - b.start)
  const out: React.ReactNode[] = []
  let at = 0
  for (const h of hits) {
    out.push(text.slice(at, h.start), <TermButton key={h.start} word={text.slice(h.start, h.end)} term={h.term} />)
    at = h.end
  }
  out.push(text.slice(at))
  return <>{out}</>
}
