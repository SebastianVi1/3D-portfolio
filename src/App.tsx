import { lazy, Suspense } from 'react'
import { NavLink, Outlet } from 'react-router'
import { islands } from './content/islands'
import { useSceneStore } from './store/scene'

const Scene = lazy(() => import('./three/Scene'))

export function App() {
  const backend = useSceneStore((state) => state.backend)

  return (
    <div className="relative h-full overflow-hidden">
      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </div>

      <header className="absolute inset-x-0 top-0 z-20 p-4">
        <nav aria-label="Principal">
          <ul className="flex flex-wrap gap-2">
            {islands.map(({ path, label }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  end
                  className="block rounded-full bg-paper px-4 py-2 font-semibold aria-[current=page]:bg-ink aria-[current=page]:text-paper"
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="absolute bottom-4 left-4 z-20 rounded-2xl bg-paper px-6 py-4">
        <Outlet />
      </main>

      {import.meta.env.DEV && (
        <p className="absolute right-4 bottom-4 z-20 rounded bg-ink px-2 py-1 font-mono text-xs text-paper">
          {backend ?? 'starting'}
        </p>
      )}
    </div>
  )
}
