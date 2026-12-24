import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Background } from './components/Background'
import { HOME_PATH, islands } from './content/islands'
import { cvs } from './content/profile'
import { useSceneStore } from './store/scene'

const menuShape = 'flex min-h-10 items-center justify-center rounded-full bg-paper hover:bg-sand short:min-h-9'
const menuItem = `${menuShape} px-2 font-display text-[15px] font-bold side:px-4 side:text-base short:px-2.5 short:text-sm`

export function App() {
  const inTheSky = useSceneStore((state) => state.opening === 'name')
  const setOpening = useSceneStore((state) => state.setOpening)
  const night = useSceneStore((state) => state.night)
  const toggleNight = useSceneStore((state) => state.toggleNight)
  const failed = useSceneStore((state) => state.status === 'failed')
  const { pathname } = useLocation()

  // The opening scene belongs to the home page.
  useEffect(() => {
    if (pathname !== HOME_PATH) setOpening('done')
  }, [pathname, setOpening])

  return (
    <div className="relative h-full overflow-hidden">
      <a
        href="#contenido"
        className="absolute top-2 left-2 z-50 -translate-y-20 rounded-lg bg-ink px-4 py-2 font-bold text-paper focus:translate-y-0"
      >
        Saltar al contenido
      </a>

      <header
        inert={inTheSky}
        className={`${inTheSky ? 'opacity-0' : ''} transition-opacity duration-700 absolute inset-x-0 top-0 z-20 p-2 side:right-auto side:max-w-[calc(100%-min(500px,50vw))] side:p-4 short:p-2`}
      >
        <nav aria-label="Principal">
          <ul className="grid grid-cols-4 gap-1.5 side:flex side:flex-wrap">
            {islands.map(({ path, label }) => (
              <li key={path}>
                <NavLink to={path} end className={`${menuItem} aria-[current=page]:bg-ink aria-[current=page]:text-paper`}>
                  {label}
                </NavLink>
              </li>
            ))}
            <li>
              <a href={cvs[0].href} target="_blank" rel="noopener" className={`${menuItem} underline underline-offset-4`}>
                CV<span className="sr-only"> en PDF (se abre en otra pestaña)</span>
              </a>
            </li>
            {/* The same switch as the lighthouse. Without 3D there is nothing to darken. */}
            {!failed && (
              <li>
                <button type="button" aria-pressed={night} onClick={toggleNight} className={`${menuShape} w-full cursor-pointer px-2.5`}>
                  <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round]">
                    {night ? (
                      <>
                        <circle cx="12" cy="12" r="4" />
                        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" />
                      </>
                    ) : (
                      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
                    )}
                  </svg>
                  <span className="sr-only">Modo noche</span>
                </button>
              </li>
            )}
          </ul>
        </nav>
      </header>

      <Outlet />

      {/* After the content in the page order, so the text comes first for keyboards and screen readers. */}
      <Background />
    </div>
  )
}
