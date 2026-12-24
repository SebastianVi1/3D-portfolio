import { Canvas } from '@react-three/fiber'
import { Suspense, useState } from 'react'
import { PCFShadowMap, WebGPURenderer } from 'three/webgpu'
import { useSceneStore } from '../store/scene'
import { RoomLight } from './RoomLight'
import { NightSky } from './NightSky'
import { HORIZON, Sky } from './Sky'
import { World } from './World'

type RendererOptions = ConstructorParameters<typeof WebGPURenderer>[0]

// Open the site with ?renderer=webgl to test the WebGL 2 fallback.
const forceWebGL = new URLSearchParams(window.location.search).get('renderer') === 'webgl'

const MAX_PIXEL_RATIO = Math.min(window.devicePixelRatio, 2)

async function createRenderer(props: unknown) {
  const { setStatus } = useSceneStore.getState()
  try {
    const renderer = new WebGPURenderer({ ...(props as RendererOptions), forceWebGL })
    await renderer.init()
    const reportLoss = renderer.onDeviceLost
    renderer.onDeviceLost = (info) => {
      reportLoss.call(renderer, info)
      // "destroyed" is the normal end of a renderer that was removed from the page.
      if (info.reason !== 'destroyed') setStatus('failed')
    }
    if (import.meta.env.DEV) console.info('Graphics backend:', 'isWebGPUBackend' in renderer.backend ? 'webgpu' : 'webgl')
    return renderer
  } catch (error) {
    // Fiber does not pass this error to an error boundary.
    setStatus('failed')
    throw error
  }
}

export default function Scene() {
  const [pixelRatio, setPixelRatio] = useState(MAX_PIXEL_RATIO)

  return (
    <Canvas
      flat
      // Lighting is baked. Naming a shadow type also avoids Fiber's default, which Three.js has removed.
      shadows={{ enabled: false, type: PCFShadowMap }}
      dpr={pixelRatio}
      camera={{ position: [0, 18, 13.5], fov: 38, near: 0.1, far: 400 }}
      gl={createRenderer}
    >
      <fog attach="fog" args={[HORIZON, 30, 85]} />
      <Sky />
      <NightSky />
      <RoomLight />
      <Suspense fallback={null}>
        <World onQualityChange={(quality) => setPixelRatio(Math.max(1, MAX_PIXEL_RATIO * (0.5 + quality / 2)))} />
      </Suspense>
    </Canvas>
  )
}
