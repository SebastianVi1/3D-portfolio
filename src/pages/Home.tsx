import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { Bubble } from '../components/Bubble'
import { primaryButton, secondaryButton } from '../components/ui'
import { HOME_PATH } from '../content/islands'
import { cvs, profile } from '../content/profile'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { usePageTitle } from '../usePageTitle'

/** The introduction of the lighthouse keeper, and then the map with the card. */
export function Home() {
  const heading = useRef<HTMLHeadingElement>(null)
  const { dialog, told, total, done, talking } = useDialog(HOME_PATH)
  const inTheSky = useSceneStore((state) => state.opening === 'name')
  const balloon = useSceneStore((state) => state.balloon)
  const setBalloon = useSceneStore((state) => state.setBalloon)
  const flying = balloon !== 'home'
  const setOpening = useSceneStore((state) => state.setOpening)
  // The card comes with the map. Whoever skips the opening while the world loads also gets it, to read meanwhile.
  const loading = useSceneStore((state) => state.status === 'loading')
  const showsCard = (done && !flying) || (loading && !inTheSky)
  const setTold = useSceneStore((state) => state.setTold)
  usePageTitle(`${profile.name} | ${profile.role}`)

  const skip = () => setTold(HOME_PATH, total)

  useEffect(() => {
    if (done) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (inTheSky) setOpening('dive')
      else setTold(HOME_PATH, Infinity)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [done, inTheSky, setOpening, setTold])

  useEffect(() => {
    if (!flying) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBalloon('home')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [flying, setBalloon])

  // At the end of the introduction, the bubble takes the focused button with it. The ride in the balloon does the same.
  useEffect(() => {
    const lost = document.activeElement === document.body && navigator.userActivation?.hasBeenActive
    if (done && !flying && lost) heading.current?.focus({ preventScroll: true })
  }, [done, flying])

  return (
    <main id="contenido">
      {!showsCard && <h1 className="sr-only">{profile.name}</h1>}
      {inTheSky && (
        <button
          type="button"
          onClick={() => setOpening('dive')}
          className="absolute bottom-8 left-1/2 z-20 min-h-11 -translate-x-1/2 cursor-pointer rounded-full bg-paper px-6 font-display text-lg font-bold hover:bg-sand short:bottom-4"
        >
          Saltar
        </button>
      )}

      {/* The cloud that hides the change from the map to the basket. Balloon.tsx waits for it to cover the screen. */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 z-10 bg-white transition-opacity duration-400 ${balloon === 'cloud' ? '' : 'opacity-0'}`}
      />
      {balloon === 'riding' && (
        <button
          type="button"
          autoFocus
          onClick={() => setBalloon('home')}
          className="absolute bottom-8 left-1/2 z-20 min-h-11 -translate-x-1/2 cursor-pointer rounded-full bg-paper px-6 font-display text-lg font-bold hover:bg-sand short:bottom-4"
        >
          Bajar del globo
        </button>
      )}

      <div
        inert={!showsCard}
        className={`${showsCard ? '' : 'opacity-0'} transition-opacity duration-700 absolute inset-x-3 bottom-3 z-20 rounded-3xl bg-paper p-5 shadow-[0_5px_0_var(--color-ink)] side:inset-x-0 side:bottom-5 side:mx-auto side:flex side:w-fit side:max-w-[min(1120px,calc(100%-40px))] side:items-center side:gap-8 side:px-7 side:py-4`}
      >
        <div className="side:shrink-0">
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-extrabold">
            {profile.name}
          </h1>
          <p className="font-display text-lg leading-tight font-semibold text-sea">{profile.role}</p>
        </div>
        <p className="mt-2 text-[15px] leading-snug side:mt-0 side:max-lg:hidden">{profile.summary}</p>
        <div className="mt-4 flex flex-wrap gap-3 side:mt-0 side:shrink-0 side:flex-nowrap">
          <Link to="/proyectos" className={primaryButton}>
            Ver proyectos
          </Link>
          <a href={cvs[0].href} target="_blank" rel="noopener" className={secondaryButton}>
            Abrir CV
          </a>
        </div>
      </div>

      {dialog && talking && (
        <Bubble
          speaker={dialog.speaker}
          line={dialog.lines[told]}
          step={told + 1}
          total={total}
          skipLabel="Saltar"
          endLabel="Ver el mapa"
          onNext={() => setTold(HOME_PATH, told + 1)}
          onSkip={skip}
        />
      )}
    </main>
  )
}
