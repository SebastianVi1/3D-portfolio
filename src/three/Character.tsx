import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { AnimationMixer, MathUtils, type Group } from 'three/webgpu'
import type { Island } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { shadowTexture } from './createWorld'

/** The models are 2.1 to 2.4 units tall. This makes them a little taller than the houses. */
const SCALE = 0.55
/** Long enough to cover the camera flight and a couple of waves after it. */
const GREETING_MS = 6000
const FADE_SECONDS = 0.3
const APPEAR_SECONDS = 0.5

const models = new Map<string, Promise<GLTF | null>>()

function loadCharacter(name: string) {
  let model = models.get(name)
  if (!model) {
    // The site works without a character, so a failed download only leaves its spot empty.
    model = new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(`/models/personajes/${name}.glb`)
      .catch((error: unknown) => {
        console.warn(`Could not load the character ${name}`, error)
        return null
      })
    models.set(name, model)
  }
  return model
}

/** True for a few seconds after the visitor opens the island's page, or picks it again. */
function useArrival(path: string) {
  const { pathname, key } = useLocation()
  const here = pathname === path
  // The visit that already got its greeting.
  const [greeted, setGreeted] = useState<string | null>(null)

  useEffect(() => {
    if (!here) return
    const timer = setTimeout(() => setGreeted(key), GREETING_MS)
    return () => clearTimeout(timer)
  }, [here, key])

  return here && greeted !== key
}

interface Props {
  island: Island
  reducedMotion: boolean
}

/** The inhabitant of an island. Waves when the visitor arrives or points at the island. */
export function Character({ island, reducedMotion }: Props) {
  const model = use(loadCharacter(island.character.model))
  return model && <Inhabitant island={island} model={model} reducedMotion={reducedMotion} />
}

function Inhabitant({ island, model, reducedMotion }: Props & { model: GLTF }) {
  const hovered = useSceneStore((state) => state.hoveredPath === island.path)
  const arrived = useArrival(island.path)
  const clip = hovered || arrived ? 'Saludo' : 'Idle'
  const group = useRef<Group>(null)
  const age = useRef(0)
  const mixer = useMemo(() => new AnimationMixer(model.scene), [model])
  const shadow = useMemo(() => shadowTexture(), [])

  useEffect(() => {
    // Without animation the model keeps its original pose, with one arm raised.
    if (reducedMotion) return
    const animation = model.animations.find(({ name }) => name === clip)
    if (!animation) return
    const action = mixer.clipAction(animation).reset().fadeIn(FADE_SECONDS).play()
    return () => {
      action.fadeOut(FADE_SECONDS)
    }
  }, [clip, mixer, model, reducedMotion])

  useEffect(() => {
    if (reducedMotion) mixer.stopAllAction()
  }, [mixer, reducedMotion])

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.1)
    age.current += step
    const size = reducedMotion ? 1 : MathUtils.smoothstep(age.current, 0, APPEAR_SECONDS)
    group.current?.scale.setScalar(SCALE * Math.max(size, 0.001))
    if (!reducedMotion) mixer.update(step)
  })

  const [x, , z] = island.view
  return (
    <group ref={group} position={island.character.position} scale={0.001}>
      {/* Face the camera of the island's page. */}
      <primitive object={model.scene} rotation-y={Math.atan2(x, z)} />
      <mesh position={[0.15, 0.03, -0.1]} rotation-x={-Math.PI / 2} scale={[2, 1.6, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}
