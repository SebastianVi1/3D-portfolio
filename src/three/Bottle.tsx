import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { mix, texture, uniform, vec3 } from 'three/tsl'
import {
  IcosahedronGeometry, InstancedMesh, MathUtils, Mesh, MeshBasicNodeMaterial, Object3D, Quaternion, Vector3,
  type Intersection, type MeshBasicMaterial, type PerspectiveCamera, type Raycaster,
} from 'three/webgpu'
import { CONTACT_PATH } from '../content/islands'
import { letterEntrance, letterWidth } from '../layout'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { noise } from './cloudName'
import { Hint } from './Hint'
import { DRAG_LIMIT } from './IslandTarget'
import { byNight } from './night'

/** Seconds from the click. The cork pops, and the letter speeds up through the neck and swoops to the visitor without a stop. */
const POP = 0.2
const SLIDE = 0.26
const FLY = 0.66
const END = 1.4
/** The page fades its letter in over the one of the world, which stays this much longer. */
const HANDOVER = 0.15
/** Closing the letter plays everything backwards, faster. */
const REWIND = 1.8

const GRAVITY = 6
/** Where the cork comes to rest on the sand. */
const SAND = 0.14
/** The letter has to be thinner to fit through the neck. */
const NECK_SCALE = 0.5
const SLIM = 0.42
/** From the camera to the letter when the page takes over. */
const LETTER_DISTANCE = 1.5
const PUFFS = 9

const RIGHT = new Vector3(1, 0, 0)
const goal = new Vector3()
const turned = new Quaternion()
const spin = new Quaternion()

/** Reports hits as the nearest ones. The clickable area of the island contains the bottle and would hide it. */
function raycastFirst(this: Mesh, raycaster: Raycaster, hits: Intersection[]) {
  const own: Intersection[] = []
  Mesh.prototype.raycast.call(this, raycaster, own)
  for (const hit of own) hits.push({ ...hit, distance: 0 })
}

/** Takes the green of the glass out of the baked paper, so it matches the letter on the page. */
const OUT_OF_THE_GLASS = vec3(1.5, 1, 1.08)

function createMotion(cork: Mesh, letter: Mesh) {
  const outOfGlass = uniform(0)
  /** At night the letter gets its own light on the way to the page, which is always bright. */
  const bright = uniform(0)
  const paper = texture((letter.userData.baked as MeshBasicMaterial).map!).rgb.mul(mix(vec3(1), OUT_OF_THE_GLASS, outOfGlass))
  const letterMaterial = new MeshBasicNodeMaterial()
  letterMaterial.colorNode = mix(byNight(paper), paper, bright)
  const corkHome = cork.position.clone()
  const letterHome = letter.position.clone()
  /** From the bottom of the bottle to its mouth. */
  const axis = corkHome.clone().sub(letterHome).normalize()
  const speed = axis.clone().multiplyScalar(1.5).setY(2.3)
  const outside = corkHome.clone().addScaledVector(axis, 0.75)
  const exitSpeed = outside.clone().sub(letterHome).multiplyScalar((2 * (END - FLY)) / (FLY - SLIDE) * 0.6)
  letter.geometry.computeBoundingBox()
  const length = letter.geometry.boundingBox!.getSize(new Vector3()).x
  const level = new Quaternion().setFromUnitVectors(axis, RIGHT)

  const material = new MeshBasicNodeMaterial()
  material.colorNode = byNight(vec3(1, 0.97, 0.9))
  const puffs = new InstancedMesh(new IcosahedronGeometry(1, 1), material, PUFFS)
  puffs.frustumCulled = false
  const dummy = new Object3D()

  /**
   * Everything depends only on `t`, so it can play backwards. `wiggle` moves the cork while the pointer is on the bottle.
   * `share` is how much of the screen width the letter takes at the end.
   */
  const pose = (t: number, wiggle: number, camera: PerspectiveCamera, share: number, visible: boolean) => {
    const shake = MathUtils.smoothstep(t, 0, POP)
    const flight = Math.max(0, t - POP)
    cork.position.copy(corkHome)
    if (flight > 0) {
      const fall = (speed.y + Math.sqrt(speed.y ** 2 + 2 * GRAVITY * (corkHome.y - SAND))) / GRAVITY
      const s = Math.min(flight, fall)
      cork.position.addScaledVector(speed, s).y -= (GRAVITY / 2) * s * s
      cork.quaternion.setFromAxisAngle(goal.set(0.3, 0.2, -1).normalize(), s * 9)
    } else {
      cork.position.addScaledVector(axis, shake * 0.09 + wiggle * 0.02)
      cork.quaternion.setFromAxisAngle(axis, Math.sin(t * 60) * 0.25 * shake + wiggle * 0.2)
    }

    // Speeding up inside the bottle, and then a curve that starts at that speed and ends at rest.
    const slide = MathUtils.clamp((t - SLIDE) / (FLY - SLIDE), 0, 1) ** 2
    const fly = MathUtils.clamp((t - FLY) / (END - FLY), 0, 1)
    const turn = MathUtils.smoothstep(fly, 0, 1)
    // Here and not above, because React may call `createMotion` twice and keep the first result.
    letter.material = letterMaterial
    outOfGlass.value = slide
    bright.value = turn
    letter.position.lerpVectors(letterHome, outside, slide)
    letter.quaternion.identity()
    let size = MathUtils.lerp(1, NECK_SCALE, MathUtils.smoothstep(slide, 0, 0.35))
    if (fly > 0) {
      // Straight ahead is the middle of the part of the screen that the sheet leaves free.
      camera.getWorldDirection(goal).multiplyScalar(LETTER_DISTANCE).add(camera.position)
      letter.position.lerp(goal, turn).addScaledVector(exitSpeed, fly * (1 - fly) ** 2)
      turned.copy(camera.quaternion).multiply(level)
      letter.quaternion.slerp(turned, turn).multiply(spin.setFromAxisAngle(axis, (1 - turn) * Math.PI * 2))
      const view = 2 * LETTER_DISTANCE * Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.aspect
      size = MathUtils.lerp(size, (share * view) / length, turn)
    }
    // Slimmer at the end, like the rolled letter of the page.
    const slim = size * MathUtils.lerp(1, SLIM, turn)
    letter.scale.set(size, slim, slim)
    letter.visible = visible

    const life = MathUtils.clamp((t - POP) / 0.6, 0, 1)
    for (let i = 0; i < PUFFS; i++) {
      const around = noise(i) * Math.PI * 2
      dummy.position.copy(corkHome).addScaledVector(axis, 0.15 + Math.sqrt(life) * (0.2 + noise(i + 0.4) * 0.5))
      dummy.position.y += Math.sin(around) * 0.26 * Math.sqrt(life) + life * 0.12
      dummy.position.z += Math.cos(around) * 0.26 * Math.sqrt(life)
      dummy.scale.setScalar(Math.sin(Math.PI * Math.sqrt(life)) * (0.05 + noise(i + 0.7) * 0.05))
      dummy.updateMatrix()
      puffs.setMatrixAt(i, dummy.matrix)
    }
    puffs.instanceMatrix.needsUpdate = true
  }

  return { puffs, pose }
}

interface Props {
  cork: Mesh
  letter: Mesh
  reducedMotion: boolean
}

/** The bottle on the contact island. A click pops the cork and brings the letter to the screen. */
export function Bottle({ cork, letter, reducedMotion }: Props) {
  const here = useLocation().pathname === CONTACT_PATH
  const { sheetOpen, done } = useDialog(CONTACT_PATH)
  const state = useSceneStore((state) => state.letter)
  const setLetter = useSceneStore((state) => state.setLetter)
  const [hovered, setHovered] = useState(false)
  const { puffs, pose } = useMemo(() => createMotion(cork, letter), [cork, letter])
  const time = useRef(0)
  const clock = useRef(0)
  const wiggle = useRef(0)
  const posed = useRef(false)
  const shownFor = useRef(0)
  const clickable = here && state === 'closed'
  const pointed = hovered && clickable
  useCursor(pointed)

  useFrame(({ camera, size }, delta) => {
    const step = Math.min(delta, 0.05)
    const before = time.current
    const closing = state === 'closed'
    if (reducedMotion) time.current = 0
    else time.current = MathUtils.clamp(before + (closing ? -step * REWIND : step), 0, END)
    if (state === 'opening' && (reducedMotion || time.current === END)) setLetter('open')

    shownFor.current = state === 'open' ? shownFor.current + step : 0
    clock.current += step
    const shaking = pointed && !reducedMotion ? Math.sin(clock.current * 16) : 0
    const resting = before === 0 && time.current === 0 && wiggle.current === 0 && shaking === 0
    wiggle.current = shaking
    if (resting && posed.current) return
    posed.current = true
    const { scale } = letterEntrance(size.width, size.height, { sheetOpen, hasDialog: !done })
    pose(time.current, wiggle.current, camera as PerspectiveCamera, (letterWidth(size.width) * scale) / size.width, reducedMotion || shownFor.current < HANDOVER)
  })

  return (
    <>
      <primitive object={puffs} />
      {clickable && (
        <mesh
          visible={false}
          position={[-6.65, 0.75, 4]}
          rotation-y={0.21}
          raycast={raycastFirst}
          onPointerOver={(event) => {
            event.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
          onClick={(event) => {
            event.stopPropagation()
            if (event.delta > DRAG_LIMIT) return
            setHovered(false)
            setLetter('opening')
          }}
        >
          <boxGeometry args={[2.6, 0.95, 0.95]} />
        </mesh>
      )}
      {pointed && <Hint position={[-6.65, 1.4, 4]}>Abrir la carta</Hint>}
    </>
  )
}
