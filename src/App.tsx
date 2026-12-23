import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Background } from './components/Background'
import { HOME_PATH, islands } from './content/islands'
import { cvs } from './content/profile'
import { useSceneStore } from './store/scene'

const menuItem =
  'flex min-h-10 items-center justify-center rounded-full bg-paper px-2 font-display text-[15px] font-bold hover:bg-sand side:px-4 side:text-base short:min-h-9 short:px-2.5 short:text-sm'

export function App() {
  const backend = useSceneStore((state) => state.backend)
  const inTheSky = useSceneStore((state) => state.opening === 'name')
  const setOpening = useSceneStore((state) => state.setOpening)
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
          <ul className="grid grid-cols-4 gap-1.5 side:flex side:flex-wrap side:gap-2 short:gap-1.5">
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
          </ul>
        </nav>
      </header>

      <Outlet />

      {/* After the content in the page order, so the text comes first for keyboards and screen readers. */}
      <Background />

      {import.meta.env.DEV && (
        <p className="absolute top-28 left-4 z-20 rounded bg-ink px-2 py-1 font-mono text-xs text-paper">
          {backend ?? 'starting'}
        </p>
      )}
    </div>
  )
}
