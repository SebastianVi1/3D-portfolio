import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { EXPERIENCE_PATH, HOME_PATH } from '../content/islands'
import { profile } from '../content/profile'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { usePageTitle } from '../usePageTitle'
import { useReducedMotion } from '../useReducedMotion'
import { Bubble } from './Bubble'
import { bringParts, type Takeoff } from './sheetMotion'
import { primaryButton } from './ui'

interface Props {
  title: string
  /** The sections of the page. The character introduces them one by one, with the lines in content/dialogs.ts. */
  parts: ReactNode[]
}

/** The content of an island page: the character's bubble, and the reading sheet that it fills. */
export function Panel({ title, parts }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const region = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLParagraphElement>(null)
  const takeoff = useRef<Takeoff | null>(null)
  const navigate = useNavigate()
  const { key, pathname } = useLocation()
  const { dialog, told, total, done, talking, looking, sheetOpen } = useDialog(pathname)
  const loading = useSceneStore((state) => state.status === 'loading')
  const ready = useSceneStore((state) => state.status === 'ready')
  const setClimbed = useSceneStore((state) => state.setClimbed)
  const setTold = useSceneStore((state) => state.setTold)
  // Whoever asks for the map gets the map, even without having heard the introduction.
  const skipIntroduction = useCallback(() => setTold(HOME_PATH, Infinity), [setTold])
  const reducedMotion = useReducedMotion()
  usePageTitle(`${title} | ${profile.name}`)

  // Move screen reader and keyboard focus to the new page, except on the first load.
  useEffect(() => {
    if (key !== 'default') heading.current?.focus({ preventScroll: true })
  }, [key])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      skipIntroduction()
      void navigate(HOME_PATH)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate, skipIntroduction])

  const next = useCallback(() => {
    takeoff.current = {
      sheetHeight: sheet.current?.offsetHeight ?? 0,
      line: line.current && { text: line.current.textContent, box: line.current.getBoundingClientRect() },
    }
    setTold(pathname, told + 1)
  }, [pathname, setTold, told])

  // Nobody has to wait for the flags of the mountain: a click on the world or a key plants them at once.
  useEffect(() => {
    if (pathname !== EXPERIENCE_PATH || !looking || !ready) return
    const busy = (target: EventTarget | null) => target instanceof Element && target.closest('a, button, #contenido') !== null
    const onClick = (event: MouseEvent) => {
      if (busy(event.target)) return
      // Before the 3D world gets it, so it does not also pick an island.
      event.stopPropagation()
      setClimbed(told + 1)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.key !== 'ArrowRight' && (busy(event.target) || (event.key !== 'Enter' && event.key !== ' '))) return
      event.preventDefault()
      setClimbed(told + 1)
    }
    window.addEventListener('click', onClick, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [pathname, looking, ready, told, setClimbed])

  const showAll = () => {
    takeoff.current = { sheetHeight: sheet.current?.offsetHeight ?? 0, line: null }
    setTold(pathname, total)
  }

  // Runs before the browser paints, so the new parts never flash in their final place.
  const partsBefore = useRef(told)
  useLayoutEffect(() => {
    const from = partsBefore.current
    const start = takeoff.current
    partsBefore.current = told
    takeoff.current = null
    if (!start || !sheet.current || !region.current) return
    if (reducedMotion) {
      const first = region.current.children[from]
      if (start.line) first?.scrollIntoView({ block: 'start' })
      else region.current.scrollTop = 0
    } else {
      bringParts(sheet.current, region.current, [...region.current.children].slice(from) as HTMLElement[], start)
    }
    // The bubble took the focused button with it.
    if (done && document.activeElement === document.body) heading.current?.focus({ preventScroll: true })
  }, [told, done, reducedMotion])

  return (
    <main id="contenido">
      {sheetOpen ? (
        <div
          ref={sheet}
          className={`absolute inset-x-0 bottom-0 z-20 flex ${done ? 'h-[56%]' : 'h-[36%]'} flex-col overflow-hidden rounded-t-3xl bg-paper shadow-[0_-4px_0_var(--color-ink)] side:top-4 side:right-4 side:bottom-auto side:left-auto side:h-auto side:max-h-[calc(100%-36px)] side:w-[min(468px,calc(50vw-32px))] side:rounded-3xl side:shadow-[0_5px_0_var(--color-ink)]`}
        >
          <div className="flex shrink-0 items-center justify-between gap-4 px-6 pt-5 pb-3">
            <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold">
              {title}
            </h1>
            <Link
              to={HOME_PATH}
              onClick={skipIntroduction}
              className="flex min-h-11 shrink-0 items-center font-bold text-sea underline underline-offset-4"
            >
              Ver el mapa
            </Link>
          </div>
          {/* Focusable so the keyboard can scroll it. */}
          <div ref={region} tabIndex={0} role="region" aria-label={title} className="min-h-0 flex-1 space-y-7 side:flex-initial overflow-y-auto overscroll-contain px-6 pb-8">
            {(done ? parts : parts.slice(0, told)).map((part, index) => (
              // The parts of a page never change order.
              <div key={index}>{part}</div>
            ))}
            {done && dialog && !loading && <Replay speaker={dialog.speaker} onReplay={() => setTold(pathname, 0)} />}
          </div>
        </div>
      ) : (
        <h1 ref={heading} tabIndex={-1} className="sr-only">
          {title}
        </h1>
      )}

      {dialog && talking && (
        <Bubble
          speaker={dialog.speaker}
          line={dialog.lines[told]}
          step={told + 1}
          total={total}
          lineRef={line}
          skipLabel="Ver todo"
          endLabel="Terminar"
          onNext={next}
          onSkip={showAll}
        />
      )}

      {/* The world is a large download, and nobody should have to wait for it to read the page. */}
      {loading && !done && (
        <div className="absolute inset-x-0 bottom-8 z-20 flex justify-center">
          <button type="button" onClick={showAll} className={`${primaryButton} cursor-pointer`}>
            Leer sin esperar
          </button>
        </div>
      )}
    </main>
  )
}

function Replay({ speaker, onReplay }: { speaker: string; onReplay: () => void }) {
  const failed = useSceneStore((state) => state.status === 'failed')
  if (failed) return null
  return (
    <button type="button" onClick={onReplay} className="min-h-11 cursor-pointer font-bold text-sea underline underline-offset-4">
      Escuchar otra vez a {speaker}
    </button>
  )
}
