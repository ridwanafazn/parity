import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { playMark } from './ui/motion'
import { Resume } from './features/guide/Resume'
import { GuidePage } from './features/guide/GuidePage'
import { InputPage } from './features/input/InputPage'
import { PracticePage } from './features/practice/PracticePage'
import { MirrorPage } from './features/mirror/MirrorPage'
import { PyraPage } from './features/pyraminx/PyraPage'
import { usePyraminx } from './features/pyraminx/store'
import { GlossaryPage } from './features/glossary/GlossaryPage'
import { Mark } from './ui/Mark'
import { MarkTransition } from './ui/MarkTransition'
import { useStore } from './ui/store'

const PAGES = [
  { hash: '#/', label: 'Selesaikan' },
  { hash: '#/latihan', label: 'Latihan' },
  { hash: '#/glosarium', label: 'Glosarium' },
]

function useHash() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb)
      return () => window.removeEventListener('hashchange', cb)
    },
    () => window.location.hash,
  )
}

export function App() {
  const hash = useHash()
  const page = PAGES.find((p) => p.hash === hash.split('?')[0]) ?? PAGES[0]
  const { theme, toggleTheme, guide } = useStore()
  const { puzzle, setPuzzle } = usePyraminx()
  const [askResume, setAskResume] = useState(() => !!useStore.getState().guide?.step)

  // Logo motion di setiap pindah halaman. Layout effect, supaya halaman baru tidak sempat terlihat dulu.
  const shownPage = useRef(page)
  useLayoutEffect(() => {
    if (shownPage.current === page) return
    shownPage.current = page
    playMark(page.label, true)
  }, [page])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-surface px-4 py-2 sm:gap-x-8 sm:px-6">
        <span className="flex items-center gap-2 font-semibold">
          <Mark className="size-6" />
          <span className={page.hash === '#/' ? 'max-[399px]:sr-only' : undefined}>Parity</span>
        </span>
        <nav aria-label="Utama" className="order-last -mx-1 flex w-full gap-1 sm:order-none sm:mx-0 sm:w-auto">
          {PAGES.map((p) => (
            <a
              key={p.hash}
              href={p.hash}
              aria-current={p === page ? 'page' : undefined}
              className="flex-1 rounded-md px-3 py-2 text-center text-sm font-medium sm:flex-none text-muted transition-colors duration-150 hover:text-text aria-[current=page]:bg-bg aria-[current=page]:text-text"
            >
              {p.label}
            </a>
          ))}
        </nav>
        {page.hash === '#/' && (
          <div className="ml-auto flex gap-1 rounded-lg border border-border p-1" role="group" aria-label="Jenis puzzle">
            {(['3x3', 'pyraminx', 'mirror'] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={puzzle === p}
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur()
                  setPuzzle(p)
                }}
                className="h-8 rounded-md px-2.5 text-sm font-medium text-muted transition-colors duration-150 hover:text-text aria-pressed:bg-bg aria-pressed:text-text"
              >
                {p === '3x3' ? '3x3' : p === 'mirror' ? 'Mirror' : 'Pyraminx'}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
          className={`${page.hash === '#/' ? '' : 'ml-auto '}grid size-10 place-items-center rounded-md border border-border transition-colors duration-150 hover:border-muted`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {theme === 'dark' ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
              </>
            ) : (
              <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
            )}
          </svg>
        </button>
      </header>
      {page.hash === '#/glosarium' ? (
        <GlossaryPage />
      ) : page.hash === '#/latihan' ? (
        <PracticePage key={hash} />
      ) : puzzle === 'pyraminx' ? (
        <PyraPage />
      ) : puzzle === 'mirror' ? (
        <MirrorPage />
      ) : guide && askResume ? (
        <Resume onContinue={() => setAskResume(false)} />
      ) : guide ? (
        <GuidePage guide={guide} />
      ) : (
        <InputPage />
      )}
      <MarkTransition />
    </div>
  )
}
