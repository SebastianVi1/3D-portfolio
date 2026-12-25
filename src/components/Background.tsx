import { Component, lazy, Suspense, type ReactNode } from 'react'
// Inline, so the name is there from the first moment of the loading screen.
import nameLogo from '../assets/logo/name.svg?inline'
import mapPicture from '../assets/mapa.webp'
import { useSceneStore } from '../store/scene'

const Scene = lazy(() => import('../three/Scene'))

/** Switches to the picture when the 3D code, the model or the renderer fails. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('The 3D world could not start.', error)
    useSceneStore.getState().setStatus('failed')
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function Loading() {
  const progress = useSceneStore((state) => state.progress)
  return (
    <div role="status" className="absolute inset-x-0 top-[28%] flex flex-col items-center gap-3 font-display text-lg font-bold side:top-[42%]">
      {/* The page already has the name as text. */}
      <img src={nameLogo} alt="" className="mb-2 w-72" />
      Cargando el archipiélago
      <div aria-hidden className="h-3 w-52 overflow-hidden rounded-full bg-paper">
        <div
          className={`h-full rounded-full bg-ink ${progress === null ? 'w-1/3 motion-safe:animate-pulse' : ''}`}
          style={progress === null ? undefined : { width: `${progress * 100}%` }}
        />
      </div>
    </div>
  )
}

/** The 3D world behind the page content, with its loading and failure states. */
export function Background() {
  const status = useSceneStore((state) => state.status)

  if (status === 'failed') {
    return <img src={mapPicture} alt="" className="absolute inset-0 size-full object-cover" />
  }
  return (
    <div className="absolute inset-0">
      <div className={`absolute inset-0 motion-safe:transition-opacity motion-safe:duration-700 ${status === 'ready' ? '' : 'opacity-0'}`}>
        <SceneBoundary>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </SceneBoundary>
      </div>
      {status === 'loading' && <Loading />}
    </div>
  )
}
