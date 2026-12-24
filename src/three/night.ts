import {
  abs, color, cos, distance, dot, length, luminance, max, mix, positionWorld, sin, smoothstep, step, texture, uniform, vec2, vec3, vec4,
} from 'three/tsl'
import { Color, MeshBasicNodeMaterial, type MeshBasicMaterial, type Node } from 'three/webgpu'

/** 0 is day and 1 is night. Every material of the world reads it. `Lighthouse` moves it. */
export const night = uniform(0)
/** Direction of the lighthouse beam, in radians around the vertical axis. 0 points at +x. */
export const beamAngle = uniform(0)

/** 0 for the narrow turning beam, and 1 when it lights a whole island. */
export const beamSpread = uniform(0)

/** Centre of the lamp, measured in archipielago.glb. */
export const LAMP = { x: -0.725, y: 3.76, z: 0.425 }

/** What is left of each colour by moonlight. */
const MOONLIGHT = vec3(0.13, 0.2, 0.42)
const BEAM_COLOR = vec3(1, 0.86, 0.55)

/** How much of the beam falls on this point, from 0 to 1. */
function beamLight() {
  const away = positionWorld.xz.sub(vec2(LAMP.x, LAMP.z))
  const reach = length(away)
  const facing = dot(away.div(max(reach, 0.001)), vec2(cos(beamAngle), sin(beamAngle)))
  return smoothstep(mix(0.975, 0.89, beamSpread), mix(0.998, 0.97, beamSpread), facing).mul(smoothstep(0.5, 1.6, reach)).mul(smoothstep(3, 17, reach).oneMinus())
}

/** The colour of something unlit, as seen by moonlight and in the beam of the lighthouse. */
export function byNight(day: Node<'vec3'>) {
  const moonlit = mix(vec3(luminance(day)), day, 0.65).mul(MOONLIGHT)
  return mix(day, moonlit.add(day.mul(BEAM_COLOR).mul(beamLight()).mul(0.5)), night)
}

/** Something that shines at night. The textures have no layer for this, so it is found by place and colour. */
interface Light {
  at: [x: number, y: number, z: number]
  /** Half the size of the box around it. */
  box: [x: number, y: number, z: number]
  /** Its colour in the texture. */
  paint: string
  glow: string
  /** Radius of the light on the ground and the things around it. */
  spill?: number
}

const window = { paint: '#fae040', glow: '#ffc04a', spill: 0.75 }
const fire = { paint: '#f1c700', glow: '#ff9a2e', spill: 1.3 }
const screen = { paint: '#00e9fe', glow: '#3cf0ff' }

/** By material name in archipielago.glb. */
const lights: Record<string, Light[]> = {
  bake_inicio: [
    { at: [LAMP.x, LAMP.y, LAMP.z], box: [0.24, 0.17, 0.24], paint: '#fdf3b2', glow: '#fff0b8' },
    { at: [1.1, 0.53, 0.95], box: [0.35, 0.11, 0.1], ...window },
    { at: [1.5, 0.53, 1.58], box: [0.33, 0.09, 0.12], ...window },
  ],
  bake_sobre_mi: [
    { at: [-8.23, 0.53, -3.48], box: [0.3, 0.12, 0.12], ...window },
    { at: [-8.68, 0.43, -2.55], box: [0.14, 0.18, 0.14], ...fire },
  ],
  bake_contacto: [
    { at: [-7.5, 0.53, 2.77], box: [0.32, 0.11, 0.1], ...window },
    { at: [-6.02, 2.27, 2.44], box: [0.12, 0.1, 0.12], paint: '#f6ec59', glow: '#ffe27a' },
  ],
  bake_experiencia: [{ at: [6.3, 0.91, -2.17], box: [0.12, 0.2, 0.12], ...fire }],
  bake_habilidades: [
    { at: [0.62, 1, -4.4], box: [0.75, 0.9, 1.6], paint: '#ed830c', glow: '#ff6a14' },
  ],
  bake_proyectos: [
    { at: [5.87, 0.36, 3.36], box: [0.6, 0.05, 0.6], ...screen },
    { at: [5.87, 1.55, 3.4], box: [0.6, 0.25, 0.4], ...screen },
    { at: [5.87, 0.95, 3.6], box: [0.3, 0.2, 0.15], ...screen },
    { at: [5.86, 2.06, 3.19], box: [0.12, 0.12, 0.12], paint: '#fdd40c', glow: '#ffd23c' },
  ],
}

function rgb(hex: string) {
  const { r, g, b } = new Color(hex)
  return vec3(r, g, b)
}

/** Adds one light to a colour that is already dark. */
function shine(shown: Node<'vec3'>, day: Node<'vec3'>, { at, box, paint, glow, spill }: Light): Node<'vec3'> {
  const away = abs(positionWorld.sub(vec3(...at)))
  const inside = step(away.x, box[0]).mul(step(away.y, box[1])).mul(step(away.z, box[2]))
  const painted = smoothstep(0.12, 0.32, distance(day, rgb(paint))).oneMinus()
  const lit = mix(shown, rgb(glow), inside.mul(painted).mul(night))
  if (!spill) return lit
  const near = smoothstep(0, spill, distance(positionWorld, vec3(...at))).oneMinus()
  return lit.add(day.mul(rgb(glow)).mul(near.pow(2)).mul(night).mul(0.7))
}

/** The same unlit material, with a night version. `repaint` changes its daylight colour first. */
export function createNightMaterial(source: MeshBasicMaterial, repaint?: (day: Node<'vec3'>) => Node<'vec3'>) {
  const material = new MeshBasicNodeMaterial({
    name: source.name, side: source.side, transparent: source.transparent, depthWrite: source.depthWrite,
  })
  const painted = paintOf(source)
  const day = repaint ? repaint(painted.rgb) : painted.rgb
  let shown: Node<'vec3'> = byNight(day)
  for (const light of lights[source.name] ?? []) shown = shine(shown, day, light)
  material.colorNode = vec4(shown, painted.a)
  return material
}

function paintOf(source: MeshBasicMaterial): Node<'vec4'> {
  const tint = vec4(color(source.color), source.opacity)
  return source.map ? texture(source.map).mul(tint) : tint
}
