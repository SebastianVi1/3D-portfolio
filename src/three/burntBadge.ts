import {
  CanvasTexture, ExtrudeGeometry, Mesh, MeshBasicNodeMaterial, Shape, SRGBColorSpace,
} from 'three/webgpu'
import { color, dot, float, normalWorld, smoothstep, texture, uniform, vec3 } from 'three/tsl'
import { noise } from './cloudName'
import { night } from './night'

const SIZE = 256
/** Radius of the hexagon in the picture. The rest is margin, so the rim never samples outside it. */
const RADIUS = SIZE * 0.47
/** Radius of the finished badge, and half of its thickness, in world units. */
const WORLD_RADIUS = 0.125
const HALF_THICKNESS = 0.024
const BEVEL = 0.009

function hexagon(context: CanvasRenderingContext2D, radius: number) {
  context.beginPath()
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 2
    context.lineTo(SIZE / 2 + Math.cos(angle) * radius, SIZE / 2 + Math.sin(angle) * radius)
  }
  context.closePath()
}

function createCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  return { canvas, context: canvas.getContext('2d')! }
}

/** Cracks from the rim towards the logo, without reaching it. */
function crackLines(seed: number) {
  return Array.from({ length: 5 }, (_, i) => {
    let angle = ((i + noise(seed + i) * 0.8) / 5) * Math.PI * 2
    let radius = RADIUS * 1.02
    const points: [number, number][] = []
    for (let step = 0; step < 5; step++) {
      points.push([SIZE / 2 + Math.cos(angle) * radius, SIZE / 2 + Math.sin(angle) * radius])
      radius -= RADIUS * (0.07 + noise(seed + i * 7 + step) * 0.045)
      angle += (noise(seed + i * 11 + step * 3) - 0.5) * 0.34
    }
    return points
  })
}

function strokeLines(context: CanvasRenderingContext2D, lines: [number, number][][], width: number, style: string) {
  context.strokeStyle = style
  context.lineCap = context.lineJoin = 'round'
  for (const points of lines) {
    // Thinner towards the end.
    for (let i = 1; i < points.length; i++) {
      context.lineWidth = width * (1 - (i - 1) / points.length)
      context.beginPath()
      context.moveTo(...points[i - 1])
      context.lineTo(...points[i])
      context.stroke()
    }
  }
}

/** The medallion of the old portfolio, with a rim and a logo in the colour of the brand, after its trip through the volcano. */
function drawFace(brand: string, logo: string, seed: number) {
  const face = createCanvas()
  const glow = createCanvas()
  const { context } = face
  const mix = (share: number, other: string) => `color-mix(in srgb, ${brand} ${share}%, ${other})`

  // The rim colours the sides too, so it fills the margin.
  const rim = context.createLinearGradient(SIZE * 0.2, 0, SIZE * 0.8, SIZE)
  rim.addColorStop(0, mix(65, 'white'))
  rim.addColorStop(0.4, brand)
  rim.addColorStop(1, mix(60, '#1a0d08'))
  context.fillStyle = rim
  context.fillRect(0, 0, SIZE, SIZE)

  const inside = context.createRadialGradient(SIZE * 0.34, SIZE * 0.26, 0, SIZE / 2, SIZE / 2, RADIUS)
  inside.addColorStop(0, mix(24, '#17191c'))
  inside.addColorStop(0.75, '#14110f')
  context.fillStyle = inside
  hexagon(context, RADIUS * 0.85)
  context.fill()

  const scale = (SIZE * 0.47) / 24
  context.save()
  context.translate(SIZE / 2 - 12 * scale, SIZE / 2 - 12 * scale)
  context.scale(scale, scale)
  context.fillStyle = brand
  context.fill(new Path2D(logo))
  context.restore()

  // Soot, thick on the rim and mostly on one side.
  const side = noise(seed) * Math.PI * 2
  for (let i = 0; i < 26; i++) {
    const angle = side + (noise(seed + i * 1.7) - 0.5) * (i < 16 ? 2.6 : 6.28)
    const distance = RADIUS * (0.86 + noise(seed + i * 2.3) * 0.18)
    const x = SIZE / 2 + Math.cos(angle) * distance
    const y = SIZE / 2 + Math.sin(angle) * distance
    const radius = SIZE * (0.05 + noise(seed + i * 3.1) * 0.09)
    const soot = context.createRadialGradient(x, y, 0, x, y, radius)
    soot.addColorStop(0, 'rgba(24,14,10,.8)')
    soot.addColorStop(0.5, 'rgba(30,17,12,.5)')
    soot.addColorStop(1, 'rgba(30,17,12,0)')
    context.fillStyle = soot
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  const cracks = crackLines(seed)
  strokeLines(context, cracks, 11, '#160b07')
  glow.context.fillStyle = 'black'
  glow.context.fillRect(0, 0, SIZE, SIZE)
  strokeLines(glow.context, cracks, 13, 'rgba(255,255,255,.22)')
  strokeLines(glow.context, cracks, 6, 'white')

  return [face.canvas, glow.canvas].map((canvas) => {
    const map = new CanvasTexture(canvas)
    map.anisotropy = 8
    return map
  })
}

/** A thick hexagon with round edges. The picture is projected from the front, so its rim also covers the sides. */
function createHexagon() {
  const shape = new Shape()
  const inner = WORLD_RADIUS - BEVEL
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 2
    const [x, y] = [Math.cos(angle) * inner, Math.sin(angle) * inner]
    if (i) shape.lineTo(x, y)
    else shape.moveTo(x, y)
  }
  const depth = (HALF_THICKNESS - BEVEL) * 2
  const geometry = new ExtrudeGeometry(shape, { depth, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 2 })
  geometry.translate(0, 0, -depth / 2)
  const { position, normal, uv } = geometry.attributes
  const scale = RADIUS / SIZE / WORLD_RADIUS
  for (let i = 0; i < position.count; i++) {
    // The back is a mirror image, or its logo would read backwards.
    const flip = normal.getZ(i) < -0.5 ? -1 : 1
    uv.setXY(i, 0.5 + position.getX(i) * scale * flip, 0.5 + position.getY(i) * scale)
  }
  return geometry
}

let geometry: ExtrudeGeometry | undefined

export function createBurntBadge(brand: string, logo: string, seed: number) {
  geometry ??= createHexagon()
  const [face, glow] = drawFace(brand, logo, seed)
  face.colorSpace = SRGBColorSpace
  /** How much the cracks glow: 0 is cold, and 1 is fresh from the volcano. */
  const heat = uniform(1)

  // Unlit like the rest of the world, with a light from above on the edges.
  const material = new MeshBasicNodeMaterial()
  const light = smoothstep(float(-0.9), float(0.75), dot(normalWorld, vec3(-0.35, 0.75, 0.55))).mul(0.65).add(0.45).mul(night.mul(0.4).oneMinus())
  const hot = color('#ff7a1c').mul(heat.mul(1.5))
  material.colorNode = texture(face).rgb.mul(light).add(texture(glow).r.mul(hot)).add(color('#ff5a10').mul(heat.pow(3).mul(0.03)))
  return { mesh: new Mesh(geometry, material), heat }
}
