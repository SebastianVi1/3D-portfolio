import { color, dot, mix, normalWorld, smoothstep, vec3 } from 'three/tsl'
import { Color, IcosahedronGeometry, InstancedMesh, MathUtils, MeshBasicNodeMaterial, Object3D, Vector3 } from 'three/webgpu'
import { FORM, PASS, passTime, planeAt, PLANE_START } from './openingScript'

const FONT = '"Baloo 2 Variable"'
const WEIGHT = 700
/** Pixels per letter height used to read the shapes. More gives a finer outline and takes longer. */
const EM = 96
/** Extra room between letters, because the puffs are wider than the strokes. In letter heights. */
const SPACING = 0.11
const LINE_HEIGHT = 0.98
/** Balls in the trail of the plane. */
const TRAIL = 46
/** Clouds under the name, which the camera passes on its way down: x, y, z and size. */
const BANKS = [
  [-4.5, -13, 1, 1.5], [5, -19, 4, 1.7], [-3.5, -26, 8.5, 1.5], [4.2, -33, 0.5, 1.6], [-5.5, -40, 3, 2],
  [3.8, -47, 9, 1.5], [6.5, -54, 3, 2], [-4.5, -60, 9.5, 1.6],
]
const BANK_BALLS = 11
/** Side of the canvas that holds one letter, in pixels. */
const CELL = Math.ceil(EM * 1.6)

interface Puff {
  x: number
  y: number
  z: number
  radius: number
  /** Height over the foot of the letter. */
  rise: number
}

const FOOT = new Color('#cfe0f3')
const TOP = new Color('#ffffff')

/** A repeatable random number from 0 to 1. */
export function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

/** Fills the shape of one letter with overlapping balls. Units are letter heights, from the start of the baseline. */
function fillLetter(context: CanvasRenderingContext2D, letter: string, seed: number): Puff[] {
  const size = CELL
  const left = EM * 0.3
  const baseline = EM * 1.15
  context.clearRect(0, 0, size, size)
  context.fillText(letter, left, baseline)
  const { data } = context.getImageData(0, 0, size, size)
  const inside = (x: number, y: number) => data[(Math.round(y) * size + Math.round(x)) * 4 + 3] > 127

  /** Distance to the outline, looking in 16 directions. */
  const depth = (x: number, y: number) => {
    for (let d = 1; d < EM * 0.3; d++) {
      for (let k = 0; k < 16; k++) {
        const angle = (k / 16) * Math.PI * 2
        if (!inside(x + Math.cos(angle) * d, y + Math.sin(angle) * d)) return d
      }
    }
    return EM * 0.3
  }

  const candidates: { x: number; y: number; depth: number; order: number }[] = []
  for (let y = 2; y < size - 2; y += 3) {
    for (let x = 2; x < size - 2; x += 3) {
      if (inside(x, y)) candidates.push({ x, y, depth: depth(x, y), order: noise(seed + x * 1.7 + y * 31.3) })
    }
  }
  // Big balls along the middle of the strokes first, then small ones that round off the outline.
  const puffs: Puff[] = []
  const place = (minDepth: number, maxDepth: number, gap: number, radius: (depth: number) => number, lift: number) => {
    const chosen: { x: number; y: number }[] = []
    candidates
      .filter((c) => c.depth >= minDepth && c.depth < maxDepth)
      .sort((a, b) => a.order - b.order)
      .forEach((c) => {
        if (chosen.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < gap)) return
        chosen.push(c)
        puffs.push({
          x: (c.x - left) / EM,
          y: (baseline - c.y) / EM,
          rise: (baseline - c.y) / EM,
          z: lift + (c.order - 0.5) * 0.03,
          radius: (radius(c.depth) * (0.88 + c.order * 0.24)) / EM,
        })
      })
  }
  place(EM * 0.055, EM, EM * 0.05, (d) => d * 1.1 + EM * 0.012, 0)
  place(EM * 0.02, EM * 0.055, EM * 0.06, (d) => d + EM * 0.03, -0.01)
  return puffs
}

/** White clouds in the shape of `lines`, centred on the origin and facing +Z. One unit is one letter height. */
export async function createCloudName(lines: string[]) {
  await document.fonts.load(`${WEIGHT} ${EM}px ${FONT}`, lines.join(''))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = CELL
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.font = `${WEIGHT} ${EM}px ${FONT}`

  const puffs: Puff[] = []
  let width = 0
  lines.forEach((line, row) => {
    const start = puffs.length
    let cursor = 0
    ;[...line].forEach((letter, index) => {
      for (const puff of fillLetter(context, letter, row * 50 + index)) puffs.push({ ...puff, x: puff.x + cursor })
      cursor += context.measureText(letter).width / EM + SPACING
    })
    const lineWidth = cursor - SPACING
    width = Math.max(width, lineWidth)
    // Capitals are about 0.62 high, so this centres the block.
    const y = ((lines.length - 1) / 2 - row) * LINE_HEIGHT - 0.31
    for (const puff of puffs.slice(start)) {
      puff.x -= lineWidth / 2
      puff.y += y
    }
  })

  const material = new MeshBasicNodeMaterial({ fog: false })
  // The light comes from above and a little from the left, as in the baked clouds of the world.
  material.colorNode = mix(color('#bdd6ee'), color('#ffffff'), smoothstep(-0.75, 0.45, dot(normalWorld, vec3(-0.45, 0.8, 0.4))))
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 3), material, puffs.length + TRAIL + BANKS.length * BANK_BALLS)
  mesh.frustumCulled = false
  const dummy = new Object3D()
  puffs.forEach((puff, i) => {
    // Each letter is a little darker towards its foot, so it reads as one cloud.
    mesh.setColorAt(i, FOOT.clone().lerp(TOP, Math.min(1, 0.15 + puff.rise * 1.6)))
  })
  for (let i = 0; i < TRAIL; i++) mesh.setColorAt(puffs.length + i, TOP)

  const put = (index: number, x: number, y: number, z: number, radius: number) => {
    dummy.position.set(x, y, z)
    dummy.scale.setScalar(Math.max(radius, 0))
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
  }
  BANKS.forEach(([x, y, z, size], bank) => {
    for (let k = 0; k < BANK_BALLS; k++) {
      const index = puffs.length + TRAIL + bank * BANK_BALLS + k
      const across = (k / (BANK_BALLS - 1)) * 2 - 1
      const seed = bank * 20 + k
      // Flat below and high in the middle, like the clouds over the islands.
      const radius = size * (0.34 + 0.3 * (1 - across * across) + 0.12 * noise(seed))
      put(index, x + across * size * 1.5, y + radius * 0.5, z + (noise(seed + 0.5) - 0.5) * size * 1.3, radius)
      mesh.setColorAt(index, TOP)
    }
  })
  const plane = new Vector3()

  /** Moves every ball to its place at `time`, in seconds from the start. The plane leaves the picture at `reach`. */
  const update = (time: number, reach: number) => {
    puffs.forEach((puff, i) => {
      const a = noise(i)
      const b = noise(i + 0.37)
      const c = noise(i + 0.71)

      // Drift in from the nearest side, a letter after the other.
      const start = (0.55 * (puff.x + width / 2)) / width + a * 0.75
      const arrival = MathUtils.clamp((time - start) / (FORM - 1.3), 0, 1)
      const away = (1 - arrival) ** 3
      const swirl = away * 2.4 + b * 6.28
      let x = puff.x + away * (Math.sign(puff.x) * (2.6 + a * 2.4) + Math.cos(swirl) * 0.7)
      let y = puff.y + away * ((b - 0.5) * 3 + Math.sin(swirl) * 0.7)
      let z = puff.z + away * (c - 0.6) * 2.5
      let radius = puff.radius * MathUtils.smoothstep(arrival, 0, 0.75)
      y += Math.sin(time * 1.2 + puff.x * 0.9) * 0.025

      // The plane pushes the balls away from its path and drags them along.
      const since = time - passTime(puff.x, reach) - a * 0.05
      if (since > 0) {
        planeAt(passTime(puff.x, reach), reach, plane)
        const push = (1 - Math.exp(-3.2 * since)) / 3.2
        const angle = Math.atan2(puff.y - plane.y, (b - 0.5) * 0.6) + (c - 0.5) * 1.2
        const near = 1 / (0.45 + Math.abs(puff.y - plane.y))
        x += push * (1.1 + a * 2.6)
        y += push * Math.sin(angle) * near * (1 + b * 1.6) + since * 0.1
        z += push * (Math.cos(angle) * near * 1.6 + (c - 0.5) * 2.4)
        radius *= (1 + push * 0.8) * (1 - MathUtils.smoothstep(since, 0.25, 1.3 + b * 0.7))
      }
      put(i, x, y, z, radius)
    })

    for (let i = 0; i < TRAIL; i++) {
      const born = PLANE_START + (i / TRAIL) * PASS
      const age = time - born
      planeAt(born, reach, plane)
      const size = age > 0 ? 0.035 + 0.1 * (1 - Math.exp(-3 * age)) : 0
      const fade = 1 - MathUtils.smoothstep(age, 0.5, 1.7)
      put(puffs.length + i, plane.x - 0.66 + age * 0.12, plane.y + 0.05 + (noise(i + 5) - 0.5) * 0.12 * (1 + age), plane.z, size * fade * (0.7 + noise(i) * 0.6))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  update(0, width)

  const dispose = () => {
    mesh.geometry.dispose()
    material.dispose()
    mesh.dispose()
  }
  return { mesh, update, dispose }
}
