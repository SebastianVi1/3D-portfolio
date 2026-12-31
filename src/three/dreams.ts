import {
  BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Mesh, Object3D, Quaternion, SphereGeometry,
  TorusGeometry, Color, MathUtils, MeshBasicNodeMaterial, Vector3, type BufferGeometry, type Material,
} from 'three/webgpu'
import { uniform } from 'three/tsl'
import { noise } from './cloudName'
import { paint } from './paint'

/** Dreams shine a little at night. */
const GLOW = 0.6

const white = paint('#ffffff', '#c3d9ef', GLOW)
const navy = paint('#2c4470', '#16264a', GLOW)
const steel = paint('#dfe7ee', '#8fa3b5', GLOW)
const red = paint('#f4503f', '#b52a2c', GLOW)
const yellow = paint('#ffcf45', '#dd9420', GLOW)
const teal = paint('#23b5a8', '#0f7a7c', GLOW)
const paper = paint('#fff8e4', '#dccfae', GLOW)
const wood = paint('#b8733f', '#7c4626', GLOW)

/** Half the size of the cloud. */
const CLOUD = { x: 1, y: 0.6 }
const RIM = 13

/** A thing in a dream. `update` places its parts `t` seconds after it appears. */
interface Dream {
  object: Group
  update: (t: number) => void
}

const UP = new Vector3(0, 1, 0)

function shape(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  return mesh
}

/** A round bar between two points. */
function bar(from: [number, number, number], to: [number, number, number], radius: number, material: Material) {
  const start = new Vector3(...from)
  const way = new Vector3(...to).sub(start)
  const mesh = shape(new CylinderGeometry(radius, radius, way.length(), 12), material)
  mesh.position.copy(start).addScaledVector(way, 0.5)
  mesh.quaternion.copy(new Quaternion().setFromUnitVectors(UP, way.normalize()))
  return mesh
}

/** Grows a little too much and settles. */
const pop = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2

/** The part of `progress` that belongs to one of several things that start one after the other. */
const turn = (progress: number, order: number) => MathUtils.clamp(progress * 1.8 - order * 0.8, 0, 1)

/** The cloud faces +Z, and the dream floats in front of it. */
function createCloud() {
  const balls = new InstancedMesh(new IcosahedronGeometry(1, 4), white, RIM + 1)
  const dummy = new Object3D()

  /** `grown` and `burst` go from 0 to 1. A burst throws the balls outwards. */
  const update = (t: number, grown: number, burst: number) => {
    for (let i = 0; i <= RIM; i++) {
      const size = pop(turn(grown, i === RIM ? 0.5 : noise(i))) * (1 - burst) ** 1.5 * (1 + Math.sin(t * 1.6 + i * 2) * 0.03)
      if (i === RIM) {
        dummy.position.set(0, 0, -0.14)
        dummy.scale.set(CLOUD.x * 0.95, CLOUD.y * 0.9, 0.14).multiplyScalar(Math.max(0, size * (1 - burst * 3)))
      } else {
        const angle = (i / RIM) * Math.PI * 2 + 0.2
        const away = (0.3 + 0.7 * turn(grown, noise(i))) * (1 + Math.sqrt(burst) * (0.5 + noise(i + 7) * 0.6))
        dummy.position.set(Math.cos(angle) * CLOUD.x * 0.8 * away, Math.sin(angle) * CLOUD.y * 0.72 * away, -0.12)
        const radius = Math.max(0, (0.25 + noise(i + 3) * 0.1) * size)
        dummy.scale.set(radius, radius, radius * 0.6)
      }
      dummy.updateMatrix()
      balls.setMatrixAt(i, dummy.matrix)
    }
    balls.instanceMatrix.needsUpdate = true
  }
  return { balls, update }
}

function createBarbell(): Dream {
  const group = new Group()
  group.add(bar([-0.62, 0, 0], [0.62, 0, 0], 0.024, steel))
  const plates: [x: number, radius: number, material: Material][] = [[0.36, 0.27, red], [0.45, 0.21, navy], [0.525, 0.14, yellow]]
  for (const side of [-1, 1]) {
    for (const [x, radius, material] of plates) {
      const plate = shape(new CylinderGeometry(radius, radius, 0.07, 32), material, x * side)
      plate.rotation.z = Math.PI / 2
      group.add(plate)
    }
  }
  /** Up with an effort, a short rest at the top, and down. */
  const update = (t: number) => {
    const beat = (t % 2.4) / 2.4
    const up = MathUtils.smoothstep(beat, 0, 0.45) - MathUtils.smoothstep(beat, 0.65, 0.9)
    const effort = Math.sin(Math.PI * MathUtils.clamp(beat / 0.65, 0, 1))
    group.position.y = -0.17 + up * 0.32
    group.rotation.set(0.12, 0.5, 0.05 + Math.sin(t * 22) * 0.025 * effort)
  }
  return { object: group, update }
}

function createBike(): Dream {
  const group = new Group()
  const wheel = (x: number) => {
    const spokes = new Group()
    spokes.position.set(x, -0.13, 0)
    spokes.add(shape(new TorusGeometry(0.22, 0.027, 12, 40), navy), shape(new SphereGeometry(0.032, 12, 8), steel))
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI
      const [c, s] = [Math.cos(angle) * 0.21, Math.sin(angle) * 0.21]
      spokes.add(bar([-c, -s, 0], [c, s, 0], 0.006, steel))
    }
    return spokes
  }
  const back = wheel(-0.36)
  const front = wheel(0.36)
  const [rear, pedals, seat, neck, fork]: [number, number, number][] = [
    [-0.36, -0.13, 0], [-0.05, -0.15, 0], [-0.14, 0.17, 0], [0.24, 0.2, 0], [0.36, -0.13, 0],
  ]
  for (const [from, to] of [[rear, pedals], [rear, seat], [pedals, seat], [seat, neck], [pedals, neck], [neck, fork]]) {
    group.add(bar(from, to, 0.024, red))
  }
  const saddle = shape(new SphereGeometry(0.075, 16, 12), navy, -0.17, 0.25)
  saddle.scale.set(1.3, 0.4, 0.8)
  group.add(
    back, front, saddle,
    bar(seat, [-0.16, 0.24, 0], 0.018, steel),
    bar(neck, [0.21, 0.31, 0], 0.018, steel),
    bar([0.21, 0.31, -0.13], [0.21, 0.31, 0.13], 0.018, steel),
    bar([0.21, 0.31, 0.13], [0.13, 0.32, 0.15], 0.024, navy),
    bar([0.21, 0.31, -0.13], [0.13, 0.32, -0.15], 0.024, navy),
    shape(new SphereGeometry(0.045, 12, 8), yellow, ...pedals),
  )
  group.rotation.y = -0.35
  const update = (t: number) => {
    back.rotation.z = front.rotation.z = -t * 5
    group.position.set(Math.sin(t * 1.1) * 0.08, Math.abs(Math.sin(t * 5)) * 0.03, 0)
    group.rotation.z = Math.sin(t * 2.2) * 0.05
  }
  return { object: group, update }
}

function createBooks(): Dream {
  const group = new Group()
  const closed = (y: number, turn: number, cover: Material) => {
    const book = new Group()
    book.add(
      shape(new BoxGeometry(0.72, 0.024, 0.46), cover, 0, 0.05), shape(new BoxGeometry(0.72, 0.024, 0.46), cover, 0, -0.05),
      shape(new BoxGeometry(0.024, 0.124, 0.46), cover, -0.36), shape(new BoxGeometry(0.68, 0.08, 0.42), paper, -0.01),
    )
    book.position.y = y
    book.rotation.y = turn
    return book
  }
  // Each half turns around the spine.
  const open = new Group()
  const halves: { half: Group; side: number }[] = []
  for (const side of [-1, 1]) {
    const half = new Group()
    half.add(
      shape(new BoxGeometry(0.4, 0.02, 0.5), yellow, side * 0.2), shape(new BoxGeometry(0.37, 0.045, 0.46), paper, side * 0.185, 0.032),
    )
    for (const [i, width] of [0.26, 0.2, 0.24].entries()) {
      half.add(shape(new BoxGeometry(width, 0.006, 0.022), steel, side * 0.19, 0.057, -0.13 + i * 0.12))
    }
    halves.push({ half, side })
    open.add(half)
  }
  const page = new Group()
  page.add(shape(new BoxGeometry(0.36, 0.008, 0.45), paper, 0.18))
  open.add(page)
  open.position.y = 0.1
  open.rotation.x = 0.25
  group.add(closed(-0.27, 0.12, red), closed(-0.143, -0.16, teal), open)
  group.rotation.set(0.5, -0.3, 0)
  /** The book opens, and then its pages turn. */
  const update = (t: number) => {
    const lean = MathUtils.lerp(1.45, 0.3, MathUtils.smoothstep(t, 0.15, 0.85))
    for (const { half, side } of halves) half.rotation.z = side * lean
    const turned = MathUtils.smoothstep((t % 1.4) / 1.4, 0.3, 0.95)
    page.visible = t > 1.4
    page.rotation.z = MathUtils.lerp(0.42, Math.PI - 0.42, turned)
    open.position.y = 0.12 + Math.sin(t * 2) * 0.02
  }
  return { object: group, update }
}

/** What the TV shows, one after the other. */
const SCENES = ['#7fe3fb', '#ffb45c', '#a78bfa', '#8ee07f', '#ff8fa3'].map((hex) => new Color(hex))
const SCENE_SECONDS = 0.7

function createTv(): Dream {
  const group = new Group()
  const light = uniform(SCENES[0].clone())
  const screen = new MeshBasicNodeMaterial()
  screen.colorNode = light
  const picture = shape(new BoxGeometry(0.56, 0.38, 0.02), screen, -0.09, 0, 0.2)
  group.add(
    shape(new BoxGeometry(0.92, 0.54, 0.36), wood), shape(new BoxGeometry(0.64, 0.46, 0.02), navy, -0.09, 0, 0.185), picture,
    bar([0, 0.27, 0], [-0.2, 0.47, 0], 0.012, steel), bar([0, 0.27, 0], [0.2, 0.47, 0], 0.012, steel),
    shape(new SphereGeometry(0.03, 12, 8), red, -0.2, 0.47), shape(new SphereGeometry(0.03, 12, 8), red, 0.2, 0.47),
    bar([-0.32, -0.27, 0], [-0.38, -0.37, 0], 0.025, navy), bar([0.32, -0.27, 0], [0.38, -0.37, 0], 0.025, navy),
  )
  for (const y of [0.13, -0.01]) {
    const knob = shape(new CylinderGeometry(0.045, 0.045, 0.05, 20), yellow, 0.35, y, 0.19)
    knob.rotation.x = Math.PI / 2
    group.add(knob)
  }
  // A play button: a cylinder with three sides.
  const play = shape(new CylinderGeometry(0.11, 0.11, 0.03, 3), white, -0.1, 0, 0.215)
  play.rotation.set(Math.PI / 2, Math.PI / 2, 0)
  group.add(play)
  group.rotation.set(0.1, -0.35, 0)
  /** The play button disappears, and the show starts. */
  const update = (t: number) => {
    const on = t > 1
    play.visible = !on
    const flicker = on ? 0.93 + 0.07 * Math.sin(t * 31) * Math.sin(t * 13) : 1
    light.value.copy(SCENES[on ? Math.floor((t - 1) / SCENE_SECONDS + 1) % SCENES.length : 0]).multiplyScalar(flicker)
    group.position.y = -0.04 + Math.sin(t * 2) * 0.015
    group.rotation.z = Math.sin(t * 3) * 0.02
  }
  return { object: group, update }
}

/** Seconds into each dream that show it best when nothing may move. */
const STILL = 0.95

/** The "Zzz" of the sleeping dog: three letters that rise one after the other. */
function createSnore() {
  const group = new Group()
  const letters = [0, 1, 2].map(() => {
    const letter = new Group()
    letter.add(
      bar([-0.3, 0.36, 0], [0.3, 0.36, 0], 0.075, white), bar([0.3, 0.36, 0], [-0.3, -0.36, 0], 0.075, white),
      bar([-0.3, -0.36, 0], [0.3, -0.36, 0], 0.075, white),
    )
    for (const [x, y] of [[-0.3, 0.36], [0.3, 0.36], [-0.3, -0.36], [0.3, -0.36]]) {
      letter.add(shape(new SphereGeometry(0.075, 12, 8), white, x, y))
    }
    group.add(letter)
    return letter
  })
  const update = (t: number, shown: number, still: boolean) => {
    letters.forEach((letter, i) => {
      const life = still ? 0.25 + i * 0.25 : (t / 3.6 + i / 3) % 1
      letter.position.set(life * 0.5 + (still ? 0 : Math.sin(life * 7) * 0.05), life * 0.85, 0)
      letter.rotation.z = 0.15 - life * 0.35
      const fade = MathUtils.smoothstep(life, 0, 0.2) * (1 - MathUtils.smoothstep(life, 0.8, 1))
      letter.scale.setScalar(Math.max(0.001, shown * fade * (0.13 + life * 0.22)))
    })
  }
  return { group, update }
}

/** Everything over the head of Sansón. The groups should face the camera. */
export function createDreams() {
  const cloud = new Group()
  const { balls, update: updateCloud } = createCloud()
  cloud.add(balls)
  // In the order of the clicks.
  const things = [createBarbell(), createBike(), createBooks(), createTv()].map(({ object, update }) => {
    const holder = new Group()
    holder.position.z = 0.38
    holder.add(object)
    cloud.add(holder)
    return { holder, update, shown: 0, time: 0 }
  })
  /** The small bubbles between the head and the cloud. */
  const bubbles = [0.07, 0.105, 0.15].map((size) => ({ size, mesh: shape(new IcosahedronGeometry(1, 4), white) }))
  const snore = createSnore()
  for (const group of [cloud, snore.group, ...bubbles.map(({ mesh }) => mesh)]) {
    // The first frames draw everything very small, and its shaders have to be ready wherever the camera is.
    group.traverse((object) => (object.frustumCulled = false))
  }

  const state = { time: 0, grown: 0, burst: 0 }

  /**
   * `dream` is the one to show, from 0, or null. `popped` bursts the cloud instead of letting it shrink.
   * Everything moves from where it is, so a click at any moment never makes it jump.
   */
  const update = (step: number, dream: number | null, popped: boolean, still: boolean) => {
    const move = (value: number, goal: number, seconds: number) =>
      still ? goal : value + MathUtils.clamp(goal - value, -step / seconds, step / seconds)
    state.time += step
    if (popped && state.grown > 0) state.burst = move(state.burst, 1, 0.45)
    else state.grown = move(state.grown, dream === null ? 0 : 1, dream === null ? 0.5 : 0.7)
    if (state.burst === 1) state.grown = state.burst = 0

    // The next thing waits until the one before has left.
    const busy = things.some(({ shown }, i) => i !== dream && shown > 0.05)
    things.forEach((thing, i) => {
      const goal = i === dream && !busy && state.grown > 0.45 ? 1 : 0
      thing.shown = move(thing.shown, goal, goal ? 0.4 : 0.16)
      if (still) thing.shown = i === dream ? 1 : 0
      thing.time = thing.shown > 0 ? thing.time + step : 0
      thing.holder.visible = thing.shown > 0 || warming > 0
      thing.holder.scale.setScalar(Math.max(0.001, pop(thing.shown) * 0.92))
      thing.update(still ? STILL : thing.time)
    })
    updateCloud(still ? 0 : state.time, state.grown, state.burst)
    bubbles.forEach(({ mesh, size }, i) => {
      const shown = pop(MathUtils.clamp(state.grown * 4 - i, 0, 1)) * (1 - state.burst)
      mesh.visible = shown > 0 || warming > 0
      mesh.scale.setScalar(Math.max(0.001, size * shown))
    })
    cloud.visible = state.grown > 0 || warming > 0
    if (warming > 0) warming--
  }
  let warming = 3

  return { cloud, bubbles: bubbles.map(({ mesh }) => mesh), snore, update }
}
