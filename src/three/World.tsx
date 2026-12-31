import { PerformanceMonitor } from '@react-three/drei/core/PerformanceMonitor'
import { useFrame } from '@react-three/fiber'
import { Suspense, use, useMemo, useRef } from 'react'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Vector3 } from 'three/webgpu'
import { islands } from '../content/islands'
import { modelFile, sansonFile } from '../downloadModel'
import { useSceneStore } from '../store/scene'
import { Badges } from './Badges'
import { Balloon } from './Balloon'
import { BigScreen } from './BigScreen'
import { Bottle } from './Bottle'
import { CameraRig } from './CameraRig'
import { Character } from './Character'
import { createWorld } from './createWorld'
import { Flags } from './Flags'
import { IslandTarget } from './IslandTarget'
import { Lighthouse } from './Lighthouse'
import { Opening } from './Opening'
import { OpenSea } from './OpenSea'
import { Sanson } from './Sanson'
import { WhaleJump } from './WhaleJump'
import { useReducedMotion } from '../useReducedMotion'

const parse = (file: ArrayBuffer) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file, '')
const model = Promise.all([modelFile.then(parse), sansonFile.then((file) => file && parse(file))])
model.catch(() => {})

interface Props {
  /** Called with a value from 0 to 1 when the frame rate calls for more or less detail. */
  onQualityChange: (quality: number) => void
}

export function World({ onQualityChange }: Props) {
  const [{ scene }, sansonModel] = use(model)
  const reducedMotion = useReducedMotion()
  const playsOpening = useSceneStore((state) => state.opening !== 'done')
  const elapsed = useRef(0)
  const frames = useRef(0)

  const { root, update, places, cork, letter, sanson, flags, whale, balloon } = useMemo(() => {
    const world = createWorld(scene, sansonModel?.scene ?? null)
    return {
      root: world.root,
      update: world.update,
      cork: world.cork,
      letter: world.letter,
      sanson: world.sanson,
      flags: world.flags,
      whale: world.whale,
      balloon: world.balloon,
      places: islands.map((island) => ({
        island,
        anchor: world.find(island.anchor).getWorldPosition(new Vector3()),
        bounds: new Box3().setFromObject(world.find(island.shore)),
      })),
    }
  }, [scene, sansonModel])

  useFrame((_, delta) => {
    // The first frame compiles the shaders, so reveal the world on the one after it.
    if (frames.current < 2 && ++frames.current === 2) useSceneStore.getState().setStatus('ready')
    if (reducedMotion) return
    // Cap the step so nothing jumps after the tab was in the background.
    elapsed.current += Math.min(delta, 0.1)
    update(elapsed.current)
  })

  return (
    <>
      <PerformanceMonitor factor={1} step={0.25} flipflops={3} onChange={({ factor }) => onQualityChange(factor)} />
      <primitive object={root} />
      {places.map((place) => (
        <IslandTarget key={place.island.path} world={root} place={place} />
      ))}
      <OpenSea world={root} places={places} />
      {islands.map((island) => (
        // Each character shows up when its own file is ready, without holding back the world.
        <Suspense key={island.path} fallback={null}>
          <Character island={island} reducedMotion={reducedMotion} />
        </Suspense>
      ))}
      <Bottle cork={cork} letter={letter} reducedMotion={reducedMotion} />
      {sanson && <Sanson pieces={sanson} reducedMotion={reducedMotion} />}
      <WhaleJump whale={whale} reducedMotion={reducedMotion} />
      <Balloon balloon={balloon} reducedMotion={reducedMotion} />
      <BigScreen reducedMotion={reducedMotion} />
      <Flags pieces={flags} reducedMotion={reducedMotion} />
      <Lighthouse reducedMotion={reducedMotion} />
      <Badges world={root} reducedMotion={reducedMotion} />
      {playsOpening && <Opening />}
      <CameraRig reducedMotion={reducedMotion} />
    </>
  )
}
