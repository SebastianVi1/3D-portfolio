import { abs, color, cos, float, Fn, mix, normalLocal, positionGeometry, select, sin, smoothstep, uniform, vec3 } from 'three/tsl'
import {
  BufferGeometry, Euler, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, MathUtils, Matrix4, Mesh, type MeshBasicMaterial,
  MeshBasicNodeMaterial, Object3D, Quaternion, RingGeometry, SphereGeometry, Vector3,
} from 'three/webgpu'
import { noise } from './cloudName'
import { byNight, createNightMaterial } from './night'
import { light, paint } from './paint'

/** Seconds from the click: the tail goes down, the whale jumps, and the tail comes back. */
const DIVE = 0.55
const JUMP_AT = 0.85
const JUMP = 1.75
const RETURN_AT = JUMP_AT + JUMP + 0.35
const RETURN = 0.8
export const JUMP_END = RETURN_AT + RETURN

/** The jump, in world units. Measured to stay clear of the islands around and of the paper plane. */
const MIDDLE = new Vector3(-3.1, 0, -1.5)
const AHEAD = new Vector3(Math.cos(MathUtils.degToRad(130)), 0, Math.sin(MathUtils.degToRad(130)))
const REACH = 1.2
const TOP = 1.35
const DEPTH = -2.1
/** The whale rolls on its side in the air, so its face and its belly are seen from the map. */
const ROLL = MathUtils.degToRad(75)

/**
 * Along the body, from the tail to the nose. It starts over the foot of the tail, which is painted dark. Each has
 * the distance from the tail, half the width, and half the height.
 */
const RINGS = [
  [-0.42, 0.165, 0.15], [-0.12, 0.195, 0.2], [0.1, 0.21, 0.215], [0.3, 0.24, 0.25], [0.55, 0.35, 0.36], [0.85, 0.46, 0.45], [1.15, 0.51, 0.49],
  [1.42, 0.49, 0.47], [1.62, 0.42, 0.4], [1.76, 0.31, 0.29], [1.84, 0.17, 0.16], [1.87, 0, 0],
]
const AROUND = 32
/** The whale turns around this point, below the foot of the tail. */
const CENTER = -0.55

/**
 * How much the body curves in the jump, in radians per unit: the half of the head and the half of the tail.
 * Above 0 the end goes towards the belly. The tail pushes the whale out and lashes when it falls.
 */
export function curveAt(share: number) {
  return {
    head: MathUtils.lerp(-0.25, 0.42, MathUtils.smoothstep(share, 0.2, 0.55)),
    tail: 0.45 * Math.sin((share * 1.25 - 0.2) * Math.PI * 2),
  }
}

/** Bends everything along the body in two arcs that meet at `CENTER`. */
function createBend() {
  const head = uniform(0)
  const tail = uniform(0)
  const bend = (withNormals: boolean) => Fn(() => {
    const along = float(CENTER).sub(positionGeometry.y).toVar()
    const curve = select(along.greaterThan(0), head, tail).toVar()
    // An arc without curvature has no radius.
    const safe = select(abs(curve).lessThan(0.001), float(0.001), curve).toVar()
    const angle = safe.mul(along).toVar()
    const [s, c] = [sin(angle).toVar(), cos(angle).toVar()]
    if (withNormals) {
      const n = normalLocal.toVar()
      normalLocal.assign(vec3(n.x, n.y.mul(c).add(n.z.mul(s)), n.z.mul(c).sub(n.y.mul(s))))
    }
    const z = positionGeometry.z
    return vec3(positionGeometry.x, float(CENTER).sub(s.div(safe)).add(z.mul(s)), c.oneMinus().div(safe).add(z.mul(c)))
  })()
  return { head, tail, body: bend(true), flukes: bend(false) }
}

/** The head points down, as the tail in the model points up. The back is towards -z. */
function createBody() {
  const points: number[] = []
  const index: number[] = []
  const steps = 48
  const last = RINGS.length - 1
  const smooth = (at: number, column: number) => {
    const i = Math.min(Math.floor(at), last - 1)
    const value = (k: number) => RINGS[MathUtils.clamp(k, 0, last)][column]
    const f = at - i
    const [a, b, c, d] = [value(i - 1), value(i), value(i + 1), value(i + 2)]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
  }
  for (let i = 0; i <= steps; i++) {
    const at = (i / steps) * last
    for (let k = 0; k < AROUND; k++) {
      const angle = (k / AROUND) * Math.PI * 2
      points.push(Math.cos(angle) * Math.max(0, smooth(at, 1)), -smooth(at, 0), Math.sin(angle) * Math.max(0, smooth(at, 2)))
      if (i === steps) continue
      const [a, b] = [i * AROUND + k, i * AROUND + ((k + 1) % AROUND)]
      index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()

  const material = new MeshBasicNodeMaterial()
  const skin = mix(color('#1d2c6b'), color('#30499d'), light)
  const belly = mix(color('#a9bdd8'), color('#f4f8ff'), light)
  // The belly starts behind the chin and fades out before the tail.
  const edge = positionGeometry.z.sub(smoothstep(-0.95, -0.2, positionGeometry.y).mul(0.5)).sub(0.1)
  material.colorNode = byNight(mix(skin, belly, smoothstep(-0.012, 0.012, edge)))
  return new Mesh(geometry, material)
}

/** A copy of a compressed geometry with its points moved by `matrix`, in plain numbers. */
function inPlace(source: BufferGeometry, matrix: Matrix4) {
  const geometry = source.clone()
  const from = source.getAttribute('position')
  const point = new Vector3()
  const points: number[] = []
  for (let i = 0; i < from.count; i++) points.push(...point.fromBufferAttribute(from, i).applyMatrix4(matrix).toArray())
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.computeBoundingSphere()
  return geometry
}

/** Builds the whale around the tail of the model. At rest only the tail is out of the water. */
export function createWhale(tail: Mesh, ripples: Mesh, tailAway: { value: number }) {
  const rest = tail.position.clone()
  const world = tail.parent!
  const whale = new Group()
  const inside = new Group()
  inside.position.y = -CENTER
  whale.add(inside)
  tail.position.set(0, 0, 0)
  const bend = createBend()
  // The bend works on the points of the geometry, so they have to be in the space of the whale.
  tail.updateMatrix()
  tail.geometry = inPlace(tail.geometry, tail.matrix)
  tail.scale.setScalar(1)
  tail.quaternion.identity()
  const flukes = createNightMaterial(tail.material as MeshBasicMaterial)
  flukes.positionNode = bend.flukes
  tail.material = flukes
  // Hidden at rest, because its first part is above the water.
  const body = new Group()
  const trunk = createBody()
  trunk.material.positionNode = bend.body
  body.add(trunk)
  inside.add(tail, body)

  const ball = new SphereGeometry(1, 24, 16)
  const add = (material: MeshBasicNodeMaterial, at: [number, number, number], size: [number, number, number], turn = 0, lean = 0) => {
    const place = new Matrix4().compose(
      new Vector3(...at), new Quaternion().setFromEuler(new Euler(lean, 0, turn)), new Vector3(...size),
    )
    material.positionNode = bend.body
    body.add(new Mesh(ball.clone().applyMatrix4(place), material))
  }
  const dark = paint('#111a3d', '#0b112b')
  const white = paint('#ffffff', '#e4ecfa')
  const fin = paint('#30499d', '#1d2c6b')
  for (const side of [-1, 1]) {
    add(white, [side * 0.44, -1.4, -0.03], [0.06, 0.105, 0.105])
    add(dark, [side * 0.475, -1.41, -0.02], [0.045, 0.072, 0.072])
    add(white, [side * 0.513, -1.435, -0.045], [0.012, 0.024, 0.024])
    add(fin, [side * 0.6, -0.98, 0.16], [0.09, 0.34, 0.17], side * 0.75, 0.25)
  }

  const splash = createSplash()
  world.add(whale, splash.group)

  const position = new Vector3()
  const forward = new Vector3()
  const back = new Vector3()
  const side = new Vector3()
  const basis = new Matrix4()

  /** Where the jump is at `share`, from 0 to 1. */
  const along = (share: number, target: Vector3) => {
    const s = share * 2 - 1
    return target.copy(MIDDLE).addScaledVector(AHEAD, s * REACH).setY(TOP - (TOP - DEPTH) * s * s)
  }

  /** Everything depends only on `t`. At 0 and at the end only the tail is out, as in the model. */
  const pose = (t: number) => {
    const jumping = t >= JUMP_AT && t < JUMP_AT + JUMP
    body.visible = jumping
    if (jumping) {
      const share = (t - JUMP_AT) / JUMP
      along(share, position)
      forward.copy(AHEAD).multiplyScalar(REACH).setY(-(TOP - DEPTH) * 2 * (share * 2 - 1)).normalize()
      side.crossVectors(forward, back.set(0, 1, 0)).normalize()
      back.crossVectors(side, forward).applyAxisAngle(forward, ROLL * MathUtils.smoothstep(share, 0.15, 0.6))
      side.crossVectors(forward, back)
      basis.makeBasis(side, forward.clone().negate(), back.clone().negate())
      whale.quaternion.setFromRotationMatrix(basis)
      whale.position.copy(position)
      const curve = curveAt(share)
      bend.head.value = curve.head
      bend.tail.value = curve.tail
      tailAway.value = 1
    } else {
      const down = t < JUMP_AT ? (t / DIVE) ** 2 : (1 - MathUtils.clamp((t - RETURN_AT) / RETURN, 0, 1)) ** 3
      whale.quaternion.identity()
      whale.position.copy(rest)
      whale.position.y += CENTER - Math.min(1, down) * 1.7
      tailAway.value = MathUtils.smoothstep(down, 0.2, 0.75)
      // A last flick of the tail before it goes.
      const flick = t > 0 && t < DIVE ? Math.sin((t / DIVE) * Math.PI) : 0
      whale.rotation.x = flick * 0.18
      bend.head.value = 0
      bend.tail.value = flick * 0.35
    }
    const calm = t < JUMP_AT ? 1 - MathUtils.smoothstep(t, 0, JUMP_AT) : MathUtils.smoothstep(t, RETURN_AT, JUMP_END)
    ripples.scale.setScalar(Math.max(calm, 0.001))
    splash.update(t)
  }
  return { pose, still: JUMP_AT + JUMP * 0.5 }
}

/** Drops and a ring of foam where the whale leaves the water and where it falls back. */
function createSplash() {
  const group = new Group()
  const DROPS = 34
  const LIFE = 1
  const half = Math.sqrt(TOP / (TOP - DEPTH))
  const at = (s: number) => MIDDLE.clone().addScaledVector(AHEAD, s * REACH).setY(0.02)
  const bursts = [
    { start: JUMP_AT + (JUMP * (1 - half)) / 2 - 0.22, place: at(-half * 0.9), force: 0.8 },
    { start: JUMP_AT + (JUMP * (1 + half)) / 2 - 0.12, place: at(half), force: 1.15 },
  ]
  const material = new MeshBasicNodeMaterial()
  material.colorNode = byNight(vec3(0.93, 0.985, 1))
  const drops = new InstancedMesh(new IcosahedronGeometry(1, 1), material, DROPS * bursts.length)
  drops.frustumCulled = false
  group.add(drops)
  const rings = bursts.map(({ place }) => {
    const strength = uniform(0)
    const foam = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
    foam.colorNode = byNight(vec3(1))
    foam.opacityNode = strength
    const ring = new Mesh(new RingGeometry(0.86, 1, 48), foam)
    ring.rotation.x = -Math.PI / 2
    ring.position.copy(place).setY(0.035)
    group.add(ring)
    return { ring, strength }
  })
  const dummy = new Object3D()
  const update = (t: number) => {
    bursts.forEach(({ start, place, force }, i) => {
      const age = t - start
      const life = MathUtils.clamp(age / LIFE, 0, 1)
      const alive = age > 0 && age < LIFE
      for (let k = 0; k < DROPS; k++) {
        const seed = i * 60 + k
        const angle = (k / DROPS + noise(seed) * 0.05) * Math.PI * 2
        const speed = (0.35 + noise(seed + 0.3) * 0.75) * force
        const up = (1.7 + noise(seed + 0.6) * 1.9) * force
        dummy.position.copy(place)
        dummy.position.x += Math.cos(angle) * (0.22 + speed * age)
        dummy.position.z += Math.sin(angle) * (0.22 + speed * age)
        dummy.position.y += up * age - 3.6 * age * age
        const size = alive && dummy.position.y > -0.1 ? (0.035 + noise(seed + 0.8) * 0.05) * (1 - life * 0.6) : 0
        dummy.scale.setScalar(size)
        dummy.updateMatrix()
        drops.setMatrixAt(i * DROPS + k, dummy.matrix)
      }
      rings[i].ring.visible = alive
      rings[i].ring.scale.setScalar(0.3 + Math.sqrt(life) * 0.75 * force)
      rings[i].strength.value = (1 - life) * 0.85
    })
    drops.instanceMatrix.needsUpdate = true
  }
  return { group, update }
}

export type Whale = ReturnType<typeof createWhale>
