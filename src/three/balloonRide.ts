import {
  CircleGeometry, CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, SphereGeometry, TorusGeometry, Vector3,
} from 'three/webgpu'
import { paint } from './paint'

/** Seconds of the way up, which joins the lap little by little, and of one lap. */
const RISE = 8
const LAP = 50
export const RIDE_SECONDS = RISE * 0.5 + LAP
/** The lap around the archipelago: outside the islands and above the clouds. */
const LAP_RADIUS = { x: 13.5, z: 11.5 }
const LAP_HEIGHT = 7.3
/** East, over the open water between Experiencia and Proyectos. */
const LAP_START = 0.05
/** Looking down, in radians, so the horizon stays at the top and the nearest island at the bottom. */
export const RIDE_PITCH = -0.46
/** From the middle of the balloon of the model to the eyes of someone in its basket. */
export const EYES = new Vector3(0, -1.25, 0)
/** Still views for visitors who prefer less motion, one in front of each island. */
export const STILL_VIEWS = 6
export const STILL_SECONDS = 5

function lapAt(angle: number, target: Vector3) {
  return target.set(Math.cos(angle) * LAP_RADIUS.x, LAP_HEIGHT, Math.sin(angle) * LAP_RADIUS.z)
}

/** Where the eyes are `t` seconds after leaving `start`. */
export function rideAt(t: number, start: Vector3, target: Vector3) {
  lapAt(LAP_START + (t / LAP) * Math.PI * 2, target)
  const out = MathUtils.smoothstep(t, 0, RISE)
  // Up first, and then out over the islands.
  const up = MathUtils.smoothstep(t, 0, RISE * 0.75)
  target.set(MathUtils.lerp(start.x, target.x, out), MathUtils.lerp(start.y, target.y, up), MathUtils.lerp(start.z, target.z, out))
  target.y += Math.sin(t * 0.9) * 0.06 * up
  return target
}

export const stillAt = (view: number, target: Vector3) => lapAt(LAP_START + (view / STILL_VIEWS) * Math.PI * 2, target)

/** The basket around the camera, with its origin at the eyes. */
export function createBasket() {
  const basket = new Group()
  const wicker = paint('#c98d4e', '#8a5528')
  wicker.side = DoubleSide
  const weave = paint('#b67a3f', '#774722')
  const leather = paint('#7a4526', '#4c2815')
  const rope = paint('#ead9b8', '#b39d76')
  const RADIUS = 0.6
  const RIM = -0.56

  const wall = new Mesh(new CylinderGeometry(RADIUS, RADIUS * 0.9, 0.5, 40, 1, true), wicker)
  wall.position.y = RIM - 0.25
  const floor = new Mesh(new CircleGeometry(RADIUS * 0.92, 40), weave)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = RIM - 0.49
  basket.add(wall, floor)
  for (let i = 0; i < 4; i++) {
    const band = new Mesh(new TorusGeometry(RADIUS - 0.008 - i * 0.011, 0.016, 6, 48), weave)
    band.rotation.x = Math.PI / 2
    band.position.y = RIM - 0.09 - i * 0.1
    basket.add(band)
  }
  const rim = new Mesh(new TorusGeometry(RADIUS, 0.026, 12, 64), leather)
  rim.rotation.x = Math.PI / 2
  rim.position.y = RIM
  basket.add(rim)
  // Straight ahead is -z, so the front ropes frame the view.
  for (const angle of [0.62, -0.62, Math.PI - 0.62, Math.PI + 0.62]) {
    const [x, z] = [Math.sin(angle) * RADIUS, -Math.cos(angle) * RADIUS]
    const line = new Mesh(new CylinderGeometry(0.008, 0.008, 2, 8), rope)
    line.position.set(x, RIM + 1, z)
    const knot = new Mesh(new SphereGeometry(0.034, 14, 10), leather)
    knot.position.set(x, RIM + 0.025, z)
    basket.add(line, knot)
  }
  basket.visible = false

  let sunk = 1
  return {
    root: basket,
    /** Around the camera, facing `heading` and swaying a little. `lower` leaves more room for the view. */
    carry(eyes: Vector3, heading: number, time: number, lower: number) {
      sunk = 0
      basket.visible = true
      basket.position.copy(eyes).y -= lower
      basket.rotation.set(Math.sin(time * 0.8) * 0.012, heading, Math.sin(time * 0.63) * 0.016)
    },
    /** After the ride it stays behind and drops out of view. */
    drop(step: number) {
      if (sunk === 1) return
      sunk = Math.min(1, sunk + step / 0.5)
      basket.position.y -= step * 3
      basket.visible = sunk < 1
    },
  }
}

/** The burner under the balloon of the model. It shines at night too. */
export function createFlame() {
  const flame = new Group()
  const outer = new Mesh(new SphereGeometry(1, 16, 12), paint('#ff9d2e', '#ff7a1a', 1))
  outer.scale.set(0.09, 0.2, 0.09)
  const inner = new Mesh(new SphereGeometry(1, 16, 12), paint('#fff2b0', '#ffe27a', 1))
  inner.scale.set(0.05, 0.12, 0.05)
  inner.position.set(0, -0.09, 0.05)
  flame.add(outer, inner)
  flame.visible = false
  return {
    root: flame,
    burn(on: boolean, balloon: Vector3, time: number) {
      flame.visible = on
      flame.position.copy(balloon).y -= 1.12
      flame.scale.setScalar(1 + Math.sin(time * 38) * 0.14)
    },
  }
}
