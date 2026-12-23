import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Box3, Vector3 } from 'three/webgpu'
import { islands } from '../content/islands'
import { CameraRig } from './CameraRig'
import { createWorld } from './createWorld'
import { IslandTarget } from './IslandTarget'
import { useReducedMotion } from './useReducedMotion'

const MODEL_URL = '/models/archipielago.glb'

export function World() {
  const { scene } = useGLTF(MODEL_URL)
  const reducedMotion = useReducedMotion()
  const elapsed = useRef(0)

  const { root, update, places } = useMemo(() => {
    const world = createWorld(scene)
    return {
      root: world.root,
      update: world.update,
      places: islands.map((island) => ({
        island,
        anchor: world.find(island.anchor).getWorldPosition(new Vector3()),
        bounds: new Box3().setFromObject(world.find(island.ground)),
      })),
    }
  }, [scene])

  useFrame((_, delta) => {
    if (reducedMotion) return
    // Cap the step so nothing jumps after the tab was in the background.
    elapsed.current += Math.min(delta, 0.1)
    update(elapsed.current)
  })

  return (
    <>
      <primitive object={root} />
      {places.map(({ island, anchor, bounds }) => (
        <IslandTarget key={island.path} island={island} anchor={anchor} bounds={bounds} />
      ))}
      <CameraRig places={places} reducedMotion={reducedMotion} />
    </>
  )
}

useGLTF.preload(MODEL_URL)
