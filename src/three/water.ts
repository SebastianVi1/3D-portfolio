import {
  cameraPosition, cos, dot, Fn, float, floor, fract, length, min, max, mix, positionWorld, sin,
  smoothstep, texture, uniform, uv, vec2, vec4,
} from 'three/tsl'
import { MeshBasicNodeMaterial, type Node, type Texture } from 'three/webgpu'
import { byNight } from './night'

/**
 * The foot and the shadow of the whale's tail are painted in the sea. This box holds both, and the water at its left
 * and right sides is clean. In world units.
 */
const TAIL = { left: -3.6, right: -1.86, back: -2.82, front: -1.12 }
/** Width of the sea that the texture covers, in world units. */
const SEA_WIDTH = 42

/**
 * Animated water over the baked sea texture: a soft distortion, moving caustics
 * and a slow swell. Port of the GLSL in web/visor_fuente.js.
 */
export function createWater(map: Texture) {
  const t = uniform(0)
  /** 1 while the whale's tail is away, which takes its foot and its shadow off the water. */
  const tailAway = uniform(0)

  const hash = (p: Node<'vec2'>) =>
    fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))).mul(43758.5453))

  /** Distance to the nearest cell border, which draws the caustic lines. */
  const cellBorder = Fn(([p]: [Node<'vec2'>]) => {
    const cell = floor(p).toVar()
    const local = fract(p).toVar()
    const nearest = float(8).toVar()
    const second = float(8).toVar()
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const offset = vec2(i, j)
        const point = sin(t.mul(0.7).add(hash(cell.add(offset)).mul(6.2831))).mul(0.4).add(0.5)
        const d = length(offset.add(point).sub(local)).toVar()
        second.assign(min(second, max(nearest, d)))
        nearest.assign(min(nearest, d))
      }
    }
    return second.sub(nearest)
  })

  const material = new MeshBasicNodeMaterial()
  material.name = 'agua'
  material.colorNode = Fn(() => {
    const x = positionWorld.x
    const z = positionWorld.z
    const wobble = vec2(
      sin(z.mul(1.7).add(t.mul(0.8))).add(sin(x.mul(1.1).sub(t.mul(0.6)))),
      cos(x.mul(1.5).add(t.mul(0.7))).add(sin(z.mul(1.2).add(t.mul(0.5)))),
    ).mul(0.0011).toVar()

    const base = texture(map, uv().add(wobble)).rgb.toVar()
    const inTail = smoothstep(TAIL.left, TAIL.left + 0.1, x).mul(smoothstep(TAIL.right - 0.1, TAIL.right, x).oneMinus())
      .mul(smoothstep(TAIL.back, TAIL.back + 0.1, z)).mul(smoothstep(TAIL.front - 0.1, TAIL.front, z).oneMinus())
    const beside = (edge: number) => texture(map, uv().add(wobble).add(vec2(float(edge).sub(x).div(SEA_WIDTH), 0))).rgb
    const across = x.sub(TAIL.left).div(TAIL.right - TAIL.left).clamp(0, 1)
    base.assign(mix(base, mix(beside(TAIL.left), beside(TAIL.right), across), inTail.mul(tailAway)))
    const shallow = smoothstep(0.28, 0.72, base.g)
    const fade = smoothstep(16, 42, length(positionWorld.sub(cameraPosition))).oneMinus().toVar()

    const border = cellBorder(vec2(x, z).mul(0.95).add(wobble.mul(90)))
    const caustics = smoothstep(0, 0.09, border).oneMinus()
    const lit = base.add(caustics.mul(0.075).mul(shallow.add(0.2)).mul(fade))

    const swell = sin(x.mul(0.8).add(z.mul(1.3)).add(t.mul(0.9)))
      .mul(sin(x.mul(1.7).sub(z.mul(0.6)).sub(t.mul(0.6))))
    return vec4(byNight(lit.mul(swell.mul(0.035).mul(fade).add(1))), 1)
  })()

  return { material, tailAway, setTime: (seconds: number) => { t.value = seconds } }
}

