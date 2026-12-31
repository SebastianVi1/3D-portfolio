import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import {
  AnimationMixer, CatmullRomCurve3, Euler, MathUtils, Quaternion, Vector3,
  type Group, type Object3D,
} from 'three/webgpu'
import { ABOUT_PATH, EXPERIENCE_PATH, HOME_PATH, type Island } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { FLIGHT_SECONDS } from './CameraRig'
import { createShadowMaterial } from './createWorld'
import { spotOf } from './spots'

/** The models are 2.1 to 2.4 units tall. This makes them about as tall as the houses. */
const SCALE = 0.26
/** Units per second. */
const SPEED = 0.26
/** Largest angle of a leg, forwards and backwards. */
const STRIDE = 0.55
/** The character turns around as the camera comes to rest, so the visitor sees it happen. */
const GREETING_DELAY_MS = FLIGHT_SECONDS * 1000 * 0.7
const GREETING_MS = 6000
const FADE_SECONDS = 0.3
const APPEAR_SECONDS = 0.5

/** The models have one arm raised to wave. This lowers it for the walk. Brasa's arm is already down. */
const LOWERED_ARM: Record<string, Euler> = {
  farero: new Euler(0, 1.1, 1.5, 'YXZ'),
  sebas: new Euler(0, 1.1, 1.5, 'YXZ'),
  cima: new Euler(0, 1.1, 1.5, 'YXZ'),
  tuerca: new Euler(0, 1.1, 1.5, 'YXZ'),
  pico: new Euler(0, 0, 2.3),
}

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

/** True for a few seconds once the camera reaches the island, also when the visitor picks its page again. */
function useArrival(path: string, onMap: boolean) {
  const { pathname, key } = useLocation()
  // The end of the introduction counts as a new visit, so the character also waves goodbye.
  const visit = `${key} ${onMap}`
  const nameInTheSky = useSceneStore((state) => state.opening === 'name')
  const here = pathname === path && !nameInTheSky
  const [greetedVisit, setGreetedVisit] = useState<string | null>(null)

  useEffect(() => {
    if (!here) return
    // The site opens without a camera flight, except on the home page.
    const delay = key === 'default' && path !== HOME_PATH ? 0 : GREETING_DELAY_MS
    const start = setTimeout(() => setGreetedVisit(visit), delay)
    const end = setTimeout(() => setGreetedVisit(null), delay + GREETING_MS)
    return () => {
      clearTimeout(start)
      clearTimeout(end)
    }
  }, [here, key, path, visit])

  return here && greetedVisit === visit
}

interface Props {
  island: Island
  reducedMotion: boolean
}

/** The inhabitant of an island. Walks around, and stops to wave when the visitor arrives or points at the island. */
export function Character({ island, reducedMotion }: Props) {
  const model = use(loadCharacter(island.character.model))
  return model && <Inhabitant island={island} model={model} reducedMotion={reducedMotion} />
}

/** Finds the parts that move during the walk. The names come from Blender and scripts/personajes.ts. */
function createWalk({ scene }: GLTF, { model, ground, path }: Island['character']) {
  const find = (ending: string) => {
    let match: Object3D | undefined
    scene.traverse((object) => {
      if (object.name.endsWith(ending)) match = object
    })
    return match
  }
  const curve = new CatmullRomCurve3(path.map(([x, z]) => new Vector3(x, ground, z)), true)
  const leftLeg = find('pierna_izq')
  const rightLeg = find('pierna_der')
  const arm = find('saludo')
  const lowered = LOWERED_ARM[model]

  // One full cycle is two steps. Matching it to the leg length keeps the feet from sliding.
  scene.updateMatrixWorld(true)
  const legLength = leftLeg ? scene.worldToLocal(leftLeg.getWorldPosition(new Vector3())).y * SCALE : 0
  const cycle = 4 * legLength * Math.sin(STRIDE)

  return {
    curve,
    length: curve.getLength(),
    cycle,
    swingLegs(angle: number) {
      if (leftLeg) leftLeg.rotation.x = angle
      if (rightLeg) rightLeg.rotation.x = -angle
    },
    arm: lowered && arm,
    armLowered: lowered && new Quaternion().setFromEuler(lowered),
  }
}

const position = new Vector3()
const direction = new Vector3()

function Inhabitant({ island, model, reducedMotion }: Props & { model: GLTF }) {
  const hovered = useSceneStore((state) => state.hoveredPath === island.path)
  const { talking, done, looking } = useDialog(island.path)
  const here = useLocation().pathname === island.path
  const arrived = useArrival(island.path, island.path === HOME_PATH && done)
  const greeting = hovered || arrived
  /** Sebas comments on the dreams of Sansón, and Cima on the flags. */
  const commenting = useSceneStore(
    (state) => (island.path === ABOUT_PATH && state.sansonActive) || (island.path === EXPERIENCE_PATH && state.flagStory !== null),
  )
  /** Stands still and faces the visitor. */
  const attentive = greeting || talking || commenting || (here && looking)
  const clip = greeting ? 'Saludo' : 'Idle'
  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const motion = useRef({
    age: 0,
    distance: 0,
    walking: 0,
    /** How far the waving arm is down, from 0 to 1. */
    armDown: 0,
    /** The arm as the animation left it, before lowering it for the walk. */
    arm: null as Quaternion | null,
  })
  const mixer = useMemo(() => new AnimationMixer(model.scene), [model])
  const walk = useMemo(() => createWalk(model, island.character), [model, island])
  const shadow = useMemo(() => createShadowMaterial(), [])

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

  useFrame(({ camera }, delta) => {
    if (!group.current || !body.current) return
    const { curve, length, cycle, swingLegs, arm, armLowered } = walk
    const state = motion.current
    const step = Math.min(delta, 0.1)

    state.age += step
    const size = reducedMotion ? 1 : MathUtils.smoothstep(state.age, 0, APPEAR_SECONDS)
    group.current.scale.setScalar(SCALE * Math.max(size, 0.001))

    // Slow down for the visitor, and speed up again afterwards.
    state.walking = reducedMotion ? 0 : MathUtils.damp(state.walking, attentive ? 0 : 1, 6, step)
    state.armDown = MathUtils.damp(state.armDown, greeting ? 0 : 1, 6, step)
    state.distance += SPEED * state.walking * step
    const along = (state.distance / length) % 1
    curve.getPointAt(along, position)
    group.current.position.copy(position)
    spotOf(island).copy(position)

    // Look ahead while walking, and at the visitor otherwise.
    if (attentive || reducedMotion) direction.copy(camera.position).sub(position)
    else curve.getTangentAt(along, direction)
    const heading = Math.atan2(direction.x, direction.z)
    const turn = MathUtils.euclideanModulo(heading - body.current.rotation.y + Math.PI, Math.PI * 2) - Math.PI
    body.current.rotation.y += reducedMotion || state.age === step ? turn : turn * (1 - Math.exp(-7 * step))

    if (reducedMotion) return

    // The mixer skips values that did not change, so give it back its own arm before updating.
    if (arm && state.arm) arm.quaternion.copy(state.arm)
    mixer.update(step)

    const swing = cycle ? Math.sin((state.distance / cycle) * Math.PI * 2) * state.walking : 0
    swingLegs(swing * STRIDE)
    body.current.rotation.z = swing * 0.06
    // The body is highest when the legs pass each other.
    body.current.position.y = cycle ? (1 - Math.abs(swing)) * state.walking * 0.05 : 0
    if (arm && armLowered) {
      state.arm = (state.arm ?? new Quaternion()).copy(arm.quaternion)
      arm.quaternion.slerp(armLowered, state.armDown)
    }
  })

  return (
    <group ref={group} scale={0.001}>
      <group ref={body}>
        <primitive object={model.scene} />
      </group>
      <mesh material={shadow} position={[0.15, 0.03, -0.1]} rotation-x={-Math.PI / 2} scale={[2, 1.6, 1]}>
        <planeGeometry />
      </mesh>
    </group>
  )
}
