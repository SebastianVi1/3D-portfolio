import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { cameraPosition, distance, length, mix, normalWorld, positionWorld, smoothstep, uv, vec3 } from 'three/tsl'
import {
  AdditiveBlending, Color, CylinderGeometry, DoubleSide, MathUtils, MeshBasicNodeMaterial, type Fog, type Group,
} from 'three/webgpu'
import { HOME_PATH, islands } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { Hint } from './Hint'
import { DRAG_LIMIT } from './useLeaveIsland'
import { beamAngle, beamSpread, LAMP, night } from './night'
import { DAY_LIGHT } from './RoomLight'
import { HORIZON, NIGHT_HORIZON } from './Sky'

/** How long it takes to get dark. */
const NIGHTFALL_SECONDS = 2
const NIGHT_LIGHT = 0.2
/** On the visited island the character stands in the beam. */
const BEAM_LIGHT = 0.38
/** Radians per second. */
const BEAM_SPEED = 0.45
/** Where the beam points at first, and always with reduced motion: over the sea, between two islands. */
const BEAM_START = 2.45
const BEAM_LENGTH = 13
/** On a phone the tower is about 14 pixels wide, too thin for a finger. */
const PORTRAIT_TARGET = 2.6
/** Down from the horizon while it turns, in radians. */
const BEAM_SLOPE = 0.12

const dayFog = new Color(HORIZON)
const nightFog = new Color(NIGHT_HORIZON)

function createBeam() {
  const geometry = new CylinderGeometry(1.35, 0.1, BEAM_LENGTH, 96, 8, true)
  // From the lamp towards +x.
  geometry.translate(0, BEAM_LENGTH / 2, 0).rotateZ(-Math.PI / 2)
  const material = new MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: AdditiveBlending,
  })
  const toCamera = cameraPosition.sub(positionWorld).normalize()
  // Soft on the outline of the cone, and gone where it would shine right into the camera.
  const soft = normalWorld.dot(toCamera).abs().pow(1.6)
  const clear = smoothstep(1.5, 5, distance(cameraPosition, positionWorld))
  material.colorNode = vec3(1, 0.88, 0.6)
  material.opacityNode = uv().y.oneMinus().pow(1.5).mul(soft).mul(clear).mul(night).mul(mix(0.38, 0.24, beamSpread))
  return { geometry, material }
}

function createHalo() {
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending })
  material.colorNode = vec3(1, 0.85, 0.5)
  material.opacityNode = smoothstep(0, 0.5, length(uv().sub(0.5))).oneMinus().pow(2.5).mul(night).mul(0.75)
  return material
}

/** Direction and slope from the lamp to the walk of the character on the visited island. The tower stands on Inicio itself. */
function aimAt(path: string) {
  const island = islands.find((island) => island.path === path)
  if (!island || path === HOME_PATH) return null
  const walk = island.character.path
  const x = walk.reduce((sum, point) => sum + point[0], 0) / walk.length - LAMP.x
  const z = walk.reduce((sum, point) => sum + point[1], 0) / walk.length - LAMP.z
  return { angle: Math.atan2(z, x), slope: Math.atan2(LAMP.y - island.character.ground, Math.hypot(x, z)) }
}

interface Props {
  reducedMotion: boolean
}

/** The lighthouse is the switch between day and night. */
export function Lighthouse({ reducedMotion }: Props) {
  const isNight = useSceneStore((state) => state.night)
  const toggleNight = useSceneStore((state) => state.toggleNight)
  const ready = useSceneStore((state) => state.opening === 'done')
  const [hovered, setHovered] = useState(false)
  const portrait = useThree((state) => state.size.width < state.size.height)
  const targetWidth = portrait ? PORTRAIT_TARGET : 1
  const beam = useMemo(() => createBeam(), [])
  const halo = useMemo(() => createHalo(), [])
  const lights = useRef<Group>(null)
  const turning = useRef<Group>(null)
  const haloSpot = useRef<Group>(null)
  const progress = useRef(isNight ? 1 : 0)
  const { pathname } = useLocation()
  const aim = useMemo(() => aimAt(pathname), [pathname])
  const angle = useRef(BEAM_START)
  const slope = useRef(BEAM_SLOPE)
  const frames = useRef(0)
  const pointed = hovered && ready
  useCursor(pointed)

  useFrame(({ camera, scene }, delta) => {
    const step = Math.min(delta, 0.1)
    const goal = isNight ? 1 : 0
    const change = MathUtils.clamp(goal - progress.current, -step / NIGHTFALL_SECONDS, step / NIGHTFALL_SECONDS)
    progress.current = reducedMotion ? goal : progress.current + change
    night.value = MathUtils.smoothstep(progress.current, 0, 1)
    ;(scene.fog as Fog | null)?.color.lerpColors(dayFog, nightFog, night.value)

    const ease = reducedMotion ? 1 : 1 - Math.exp(-2.5 * step)
    if (aim) {
      const turn = MathUtils.euclideanModulo(aim.angle - angle.current + Math.PI, Math.PI * 2) - Math.PI
      angle.current += turn * ease
    } else if (reducedMotion) angle.current = BEAM_START
    else if (night.value > 0) angle.current = (angle.current + BEAM_SPEED * step) % (Math.PI * 2)
    slope.current += ((aim?.slope ?? BEAM_SLOPE) - slope.current) * ease
    beamSpread.value += ((aim ? 1 : 0) - beamSpread.value) * ease
    beamAngle.value = angle.current
    const nightLight = MathUtils.lerp(NIGHT_LIGHT, BEAM_LIGHT, beamSpread.value)
    scene.environmentIntensity = MathUtils.lerp(DAY_LIGHT, nightLight, night.value)
    turning.current?.rotation.set(0, -angle.current, -slope.current, 'YXZ')
    haloSpot.current?.quaternion.copy(camera.quaternion)
    // Drawn once at the start, so the first nightfall does not stop to compile them.
    if (lights.current) lights.current.visible = night.value > 0 || frames.current++ < 3
  })

  return (
    <>
      {/* Taller than the area of the island, so the pointer finds the tower first. */}
      <mesh
        visible={false}
        position={[LAMP.x, 3, LAMP.z]}
        scale={[targetWidth, 1, targetWidth]}
        onPointerOver={(event) => {
          event.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
        onClick={(event) => {
          event.stopPropagation()
          if (ready && event.delta <= DRAG_LIMIT) toggleNight()
        }}
      >
        <cylinderGeometry args={[0.46, 0.5, 3.1, 12]} />
      </mesh>

      <group ref={lights} position={[LAMP.x, LAMP.y, LAMP.z]}>
        <group ref={turning}>
          <mesh geometry={beam.geometry} material={beam.material} />
        </group>
        <group ref={haloSpot}>
          <mesh material={halo}>
            <planeGeometry args={[2.6, 2.6]} />
          </mesh>
        </group>
      </group>

      {pointed && <Hint position={[LAMP.x, 4.7, LAMP.z]}>{isNight ? 'Apagar el faro' : 'Encender el faro'}</Hint>}
    </>
  )
}
