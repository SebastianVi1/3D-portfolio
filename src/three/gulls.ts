import { abs, cos, positionLocal, sign, sin, smoothstep, uniform, vec3 } from 'three/tsl'
import { MathUtils, MeshBasicNodeMaterial, type Mesh, type MeshBasicMaterial } from 'three/webgpu'

interface Flight {
  /** Direction the gull faces in the model, in radians around the vertical axis. */
  facing: number
  /** Centre of the circle it flies, as x and z. It stays over water, away from the view of each island page. */
  center: [x: number, z: number]
  radius: number
  height: number
  /** Position on the circle at the start, in radians. */
  start: number
  /** 1 or -1: which way around. */
  turn: number
}

/** By object name in archipielago.glb. Gulls that share a circle fly together. */
const flights: Record<string, Flight> = {
  gaviota: { facing: -2.5, center: [-2.9, -2.9], radius: 1.1, height: 1.95, start: 0, turn: 1 },
  gaviota_1: { facing: -2.68, center: [-2.9, -2.9], radius: 1.35, height: 2.15, start: -0.75, turn: 1 },
  gaviota_2: { facing: -0.46, center: [3.1, -2.3], radius: 0.95, height: 1.9, start: 2, turn: -1 },
  gaviota_3: { facing: -2.36, center: [-3.4, 6.1], radius: 1.1, height: 1.8, start: 1, turn: -1 },
  gaviota_4: { facing: -2.36, center: [-3.4, 6.1], radius: 1.35, height: 2, start: 1.75, turn: -1 },
  gaviota_5: { facing: -2.94, center: [2.4, 6.4], radius: 1.2, height: 1.9, start: 3, turn: 1 },
}

/** Units per second. */
const SPEED = 0.7
/** Radians per second of the wing beat, a little over two beats per second. */
const BEAT = 14
/** Lean into the turn, in radians. */
const BANK = 0.3

/** Bends the wings of a gull that faces +z. The body, close to the middle, stays rigid. */
function createWings(source: MeshBasicMaterial) {
  const beat = uniform(0)
  const strength = uniform(0)

  const side = sign(positionLocal.x)
  const reach = abs(positionLocal.x)
  const wing = smoothstep(0.04, 0.12, reach)
  // The tips follow the shoulders a moment later, which makes the wing look flexible.
  const angle = sin(beat.sub(reach.mul(3))).mul(strength).sub(0.12).mul(wing)
  const material = new MeshBasicNodeMaterial({ map: source.map, side: source.side })
  material.positionNode = vec3(
    reach.mul(cos(angle)).sub(positionLocal.y.mul(sin(angle))).mul(side),
    reach.mul(sin(angle)).add(positionLocal.y.mul(cos(angle))),
    positionLocal.z,
  )
  return { material, beat, strength }
}

/** Makes a gull circle over the sea, beating its wings and gliding by turns. */
export function createGull(gull: Mesh, index: number) {
  const flight = flights[gull.name]
  if (!flight) throw new Error(`No flight for the gull: ${gull.name}`)
  const { facing, center, radius, height, start, turn } = flight

  const { material, beat, strength } = createWings(gull.material as MeshBasicMaterial)
  gull.material = material
  gull.geometry = gull.geometry.clone().rotateY(-facing)
  gull.rotation.order = 'YXZ'

  return (t: number) => {
    const angle = start + (turn * SPEED * t) / radius
    // Mostly beating, with a short glide every few seconds.
    const effort = MathUtils.smoothstep(Math.sin(t * 0.9 + index * 1.9), -0.75, -0.2)
    beat.value = t * BEAT + index * 1.3
    strength.value = 0.06 + effort * 0.55

    gull.position.set(
      center[0] + Math.sin(angle) * radius,
      // The body rises as the wings push down.
      height + Math.sin(t * 0.5 + index) * 0.12 - Math.sin(beat.value) * effort * 0.02,
      center[1] + Math.cos(angle) * radius,
    )
    gull.rotation.set(-0.08 * effort, angle + (turn * Math.PI) / 2, -turn * BANK)
  }
}
