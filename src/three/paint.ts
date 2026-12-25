import { color, dot, mix, normalWorld, smoothstep, vec3 } from 'three/tsl'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import { byNight } from './night'

/** Light from above and a little from the left, as in the baked world. */
export const light = smoothstep(-0.75, 0.6, dot(normalWorld, vec3(-0.45, 0.8, 0.4)))

/**
 * A plain colour with a soft shade, for small things made in code. `shade` is its colour away from the light.
 * `glow` is the share of its daylight colour that it keeps at night.
 */
export function paint(base: string, shade: string, glow = 0) {
  const material = new MeshBasicNodeMaterial()
  const day = mix(color(shade), color(base), light)
  material.colorNode = glow ? mix(byNight(day), day, glow) : byNight(day)
  return material
}
