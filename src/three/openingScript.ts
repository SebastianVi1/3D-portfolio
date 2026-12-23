import { MathUtils, Vector3 } from 'three/webgpu'

/** The opening scene, in seconds: the clouds form the name, the visitor reads it, and the plane breaks it. */
export const FORM = 2.5
export const HOLD = 2
export const PASS = 1.5
export const PLANE_START = FORM + HOLD
export const OPENING_END = PLANE_START + PASS

/** So far above the islands that only the sky is in view. */
export const NAME_POSITION = new Vector3(0, 90, 0)
/** Space for the name and the plane, in letter heights. */
const FRAME_WIDTH = 6.1
const FRAME_HEIGHT = 3.5

/** Distance from the camera to the name, for any screen. */
export function nameDistance(fov: number, aspect: number) {
  const half = Math.tan(MathUtils.degToRad(fov) / 2)
  return Math.max(FRAME_WIDTH / 2 / half / aspect, FRAME_HEIGHT / 2 / half)
}

/** Half of the width that the camera sees at the name. */
export function halfWidth(fov: number, aspect: number) {
  return nameDistance(fov, aspect) * Math.tan(MathUtils.degToRad(fov) / 2) * aspect
}

/** Where the plane is, relative to the name. It flies from left to right between both lines. `reach` is where it leaves. */
export function planeAt(time: number, reach: number, target: Vector3) {
  const progress = (time - PLANE_START) / PASS
  return target.set(
    MathUtils.lerp(-reach, reach, progress),
    Math.sin(progress * Math.PI * 2 + 0.4) * 0.16 - 0.02,
    0.15 + progress * progress * 0.7,
  )
}

/** When the plane gets to `x`. */
export function passTime(x: number, reach: number) {
  return PLANE_START + ((x + reach) / (reach * 2)) * PASS
}
