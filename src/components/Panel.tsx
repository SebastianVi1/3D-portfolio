import { useEffect, useRef, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { HOME_PATH } from '../content/islands'
import { profile } from '../content/profile'
import { usePageTitle } from '../usePageTitle'

interface Props {
  title: string
  children: ReactNode
}

/** The reading panel of an island page. */
export function Panel({ title, children }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const navigate = useNavigate()
  const { key } = useLocation()
  usePageTitle(`${title} | ${profile.name}`)

  // Move screen reader and keyboard focus to the new page, except on the first load.
  useEffect(() => {
    if (key !== 'default') heading.current?.focus({ preventScroll: true })
  }, [key])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') void navigate(HOME_PATH)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate])

  return (
    <main
      id="contenido"
      className="absolute inset-x-0 bottom-0 z-20 flex h-[56%] flex-col rounded-t-3xl bg-paper shadow-[0_-4px_0_var(--color-ink)] side:top-4 side:right-4 side:bottom-auto side:left-auto side:h-auto side:max-h-[calc(100%-36px)] side:w-[min(468px,calc(50vw-32px))] side:rounded-3xl side:shadow-[0_5px_0_var(--color-ink)]"
    >
      <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-3">
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold">
          {title}
        </h1>
        <Link to={HOME_PATH} className="flex min-h-11 shrink-0 items-center font-bold text-sea underline underline-offset-4">
          Ver el mapa
        </Link>
      </div>
      {/* Focusable so the keyboard can scroll it. */}
      <div tabIndex={0} role="region" aria-label={title} className="min-h-0 flex-1 space-y-7 side:flex-initial overflow-y-auto overscroll-contain px-6 pb-8">
        {children}
      </div>
    </main>
  )
}
