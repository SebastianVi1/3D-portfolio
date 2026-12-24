import { max, positionWorld, smoothstep, uniform, vec3 } from 'three/tsl'
import {
  Box3, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Vector3,
  type Material, type Node,
} from 'three/webgpu'
import { detachPiece } from './detachPiece'

export interface FlagPiece {
  /** Its origin is the foot of the pole. */
  flag: Group
  /** Where the foot goes when the flag is planted. */
  place: Vector3
  height: number
  /** Moves the cloth. `amount` is how far its loose end goes, in world units. */
  wave: (time: number, amount: number) => void
}

type Point = [x: number, y: number, z: number]

/** The foot of each pole in archipielago.glb, in the order of content/flags.ts. */
const SUMMIT: Point = [7.265, 3.59, -3.315]
const PURPLE: Point = [7.305, 1.7, -2.545]
const RED: Point = [6.265, 0.42, -4.365]
const YELLOW: Point = [7.375, 0.2, -1.665]
const TEAL: Point = [8.065, 0.2, -5.125]
const ORANGE: Point = [8.445, 1.06, -3.725]

/**
 * Where they are planted. The red, yellow and teal ones were behind the mountain or the trees, so they move to the side
 * that the camera sees. The one without `from` is not in the model: it is a copy of the yellow one.
 */
const PLACES: { from?: Point; to: Point; color?: string }[] = [
  { from: SUMMIT, to: SUMMIT },
  { from: PURPLE, to: PURPLE },
  { from: RED, to: [6.34, 1.2, -2.82] },
  { to: [6.69, 1.19, -2.31], color: '#e8559a' },
  { from: YELLOW, to: [7.81, 1, -2.29] },
  { from: TEAL, to: [6.85, 2.17, -2.89] },
  { from: ORANGE, to: ORANGE },
]

/** The corners of a small triangle grid, so the cloth can bend. */
function subdivide(corners: number[][], times: number): number[][] {
  if (!times) return corners
  const middle = (a: number[], b: number[]) => a.map((value, i) => (value + b[i]) / 2)
  const smaller: number[][] = []
  for (let i = 0; i < corners.length; i += 3) {
    const [a, b, c] = corners.slice(i, i + 3)
    const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)]
    smaller.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
  }
  return subdivide(smaller, times - 1)
}

/** `corners` are x, y, z, u and v, relative to the foot of the pole. */
function createFlag(pole: number[][], cloth: number[][], material: Material, clothMaterial: Material, place: Point): FlagPiece {
  const build = (corners: number[][], ownMaterial: Material) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(corners.flatMap((corner) => corner.slice(0, 3)), 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(corners.flatMap((corner) => corner.slice(3)), 2))
    return new Mesh(geometry, ownMaterial)
  }
  const sheet = build(subdivide(cloth, 3), clothMaterial)
  // It moves a little outside its resting bounds.
  sheet.frustumCulled = false
  const flag = new Group()
  flag.add(build(pole, material), sheet)

  const { position } = sheet.geometry.attributes
  const rest = Array.from(position.array)
  const length = Math.max(...cloth.map(([x]) => x))
  const wave = (time: number, amount: number) => {
    for (let i = 0; i < position.count; i++) {
      const along = Math.max(0, rest[i * 3] / length)
      position.setZ(i, rest[i * 3 + 2] + Math.sin(time * 7 - along * 5) * along * amount)
      position.setY(i, rest[i * 3 + 1] + Math.sin(time * 5 - along * 4) * along * amount * 0.3)
    }
    position.needsUpdate = true
  }
  return { flag, place: new Vector3(...place), height: Math.max(...pole.map(([, y]) => y)), wave }
}

/** Cuts the flags out of the mountain. Their place is set, but they are not in the scene yet. */
export function createFlagPieces(island: Mesh): FlagPiece[] {
  /**
   * The pole and the cloth meet at the top of the pole, so a small box there finds both. Lower down there are trees and
   * grass next to some, and the tip of the mountain is inside the foot of the one on the summit.
   */
  const cut = (foot: Point) => {
    const at = new Vector3(...foot)
    const top = foot === SUMMIT ? 1.45 : 0.66
    const { geometry, position: center } = detachPiece(
      island, new Box3(new Vector3(-0.035, top - 0.04, -0.035).add(at), new Vector3(0.035, top + 0.04, 0.035).add(at)), true,
    )
    const { position, uv } = geometry.attributes
    center.sub(at)
    const pole: number[][] = []
    const cloth: number[][] = []
    for (let i = 0; i < position.count; i += 3) {
      const corners = [i, i + 1, i + 2].map((k) => [
        position.getX(k) + center.x, position.getY(k) + center.y, position.getZ(k) + center.z, uv.getX(k), uv.getY(k),
      ])
      const wide = corners.some(([x]) => x > 0.05)
      ;(wide ? cloth : pole).push(...corners)
    }
    return { pole, cloth }
  }

  const material = island.material as Material
  const pieces = PLACES.map(({ from }) => from && cut(from))
  const piece = (foot: Point) => pieces[PLACES.findIndex(({ from }) => from === foot)]!
  // The poles that stood in the grass have a dark foot, so every small flag gets the pole of the purple one.
  // Its own foot was in the ground, so they stand a little deeper.
  const pole = piece(PURPLE).pole
  return PLACES.map(({ to, color }, i) => {
    const { cloth } = pieces[i] ?? piece(YELLOW)
    const clothMaterial = color ? new MeshBasicMaterial({ color, side: DoubleSide }) : material
    return createFlag(i ? pole : piece(SUMMIT).pole, cloth, material, clothMaterial, to)
  })
}

/** 1 while the purple flag is planted. Its shadow is painted on the path, so it has to come and go with it. */
export const purpleShadow = uniform(0)

const path = new Color('#efb765')

/** Takes the painted shadows of the purple and the yellow flag off the path. The yellow one is no longer there. */
export function withoutFlagShadows(day: Node<'vec3'>): Node<'vec3'> {
  const near = ([x, y, z]: Point, [width, height, depth]: Point) => {
    const away = positionWorld.sub(vec3(x, y, z)).abs()
    return smoothstep(width - 0.08, width, away.x).oneMinus()
      .mul(smoothstep(height - 0.08, height, away.y).oneMinus())
      .mul(smoothstep(depth - 0.08, depth, away.z).oneMinus())
  }
  // Only the sand of the path, not the snow, the rock or the grass next to it.
  const sandy = smoothstep(1.6, 2.4, day.r.div(day.b.add(0.01))).mul(smoothstep(1.05, 1.25, day.r.div(day.g.add(0.01))))
  const purple = near([7.62, 1.85, -2.5], [0.5, 0.45, 0.5]).mul(purpleShadow.oneMinus())
  const yellow = near([7.75, 0.4, -1.75], [0.6, 0.4, 0.5])
  const lit = max(day, vec3(path.r, path.g, path.b))
  return day.add(lit.sub(day).mul(sandy).mul(max(purple, yellow)))
}
