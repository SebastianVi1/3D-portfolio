import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  Color, IcosahedronGeometry, InstancedMesh, MathUtils, MeshBasicNodeMaterial, Object3D, Quaternion, Raycaster, Vector3,
} from 'three/webgpu'
import { mix, vec3 } from 'three/tsl'
import { skillBadges } from '../content/skillBadges'
import { skillGroups } from '../content/skills'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { createBurntBadge } from './burntBadge'
import { noise } from './cloudName'
import { night } from './night'

const VOLCANO_PATH = '/habilidades'

const CRATER = new Vector3(0.42, 1.75, -6.15)
/** The times of a flight, in seconds. The badge waits in the air for a moment, large and facing the visitor. */
const RISE = 0.75
const HANG = 1.8
/** The wait in the air when several eruptions follow each other, and the time between those. */
const SHORT_HANG = 0.6
const NEXT_ERUPTION = 1.5
const FALL = 0.7
const BOUNCE = 0.4
/** Time between two badges of an eruption, about as fast as reading their names. */
const GAP = 0.32
const SHORT_GAP = 0.09
/** When the visitor moves on early, the next eruption gives the badges in the air this long to get out of the way. */
const CLEARING = 0.6
const AIR_SCALE = 2
/** The centre of a landed badge is this far above the ground, so its foot is in the sand. */
const SUNK = 0.075
/** Height of the badges in the air: over the speech bubble and under the menu. The bubble is higher up on phones. */
const TOP = 2.75
const PORTRAIT_TOP = 4.4

/** Puffs of smoke per badge, and the life of each. */
const PUFFS = 9
const PUFF_SECONDS = 1.5
/** Drops of lava per eruption. */
const DROPS = 26
const DROP_SECONDS = 1.3
const GRAVITY = 5

const smokeColor = new Color('#a59fa6')
const lavaColors = [new Color('#ff8a1f'), new Color('#ffc13b'), new Color('#f2541b')]

const place = new Vector3()
const facing = new Quaternion()
const spin = new Quaternion()
const spinAxis = new Vector3()

function createBadges(world: Object3D) {
  const ray = new Raycaster()
  const inGroup = skillGroups.map(() => 0)

  const badges = skillBadges.map(({ skill, color, logo, spot: [x, z] }, i) => {
    const group = skillGroups.findIndex(({ skills }) => skills.includes(skill))
    const order = inGroup[group]++
    const { mesh, heat } = createBurntBadge(color, logo, i * 13.7)
    mesh.visible = false

    ray.set(new Vector3(x, 8, z), new Vector3(0, -1, 0))
    const ground = ray.intersectObject(world, true)[0]?.point.y ?? 0.1
    // Leaning back towards the camera, each one a little different.
    const pose = new Object3D()
    pose.rotation.set(-0.42 - noise(i) * 0.3, (noise(i + 0.3) - 0.5) * 0.7 - x * 0.08, (noise(i + 0.6) - 0.5) * 0.7, 'YXZ')

    return {
      mesh, heat, group, order,
      land: new Vector3(x, ground + SUNK, z),
      pose: pose.quaternion,
      // A fan over the crater. `throwUpTo` sets the height.
      top: new Vector3(CRATER.x + (order - 2) * 0.72, 0, CRATER.z + 1.1),
      axis: new Vector3(noise(i + 1) - 0.5, 1, noise(i + 2) - 0.5).normalize(),
      /** When it leaves the crater, or null while it is still inside. */
      start: null as number | null,
      /** How long it waits in the air. */
      hang: HANG,
    }
  })
  type Badge = (typeof badges)[number]

  const smokeCount = badges.length * PUFFS
  const bitMaterial = new MeshBasicNodeMaterial()
  bitMaterial.colorNode = mix(vec3(1), vec3(0.45, 0.5, 0.65), night)
  const bits = new InstancedMesh(new IcosahedronGeometry(1, 1), bitMaterial, smokeCount + DROPS * skillGroups.length)
  bits.frustumCulled = false
  for (let i = 0; i < bits.count; i++) {
    bits.setColorAt(i, i < smokeCount ? smokeColor : lavaColors[i % lavaColors.length])
  }
  const eruptions = skillGroups.map(() => -Infinity)

  const dummy = new Object3D()
  const put = (index: number, position: Vector3, radius: number) => {
    dummy.position.copy(position)
    dummy.scale.setScalar(Math.max(radius, 0))
    dummy.updateMatrix()
    bits.setMatrixAt(index, dummy.matrix)
  }
  // Until the first eruption they have no size. Otherwise they would show as big balls in the middle of the map.
  for (let i = 0; i < bits.count; i++) put(i, CRATER, 0)

  /** Where a badge is, `age` seconds after leaving the crater. */
  const positionAt = ({ top, land, order, hang }: Badge, age: number, target: Vector3) => {
    if (age < RISE) return target.lerpVectors(CRATER, top, 1 - (1 - age / RISE) ** 3)
    if (age < RISE + hang) {
      target.copy(top)
      target.y += Math.sin((age - RISE) * 2.4 + order) * 0.04 - Math.sin(order) * 0.04
      return target
    }
    const fall = Math.min(1, (age - RISE - hang) / FALL)
    target.lerpVectors(top, land, fall)
    target.y = MathUtils.lerp(top.y, land.y, fall * fall)
    const bounce = MathUtils.clamp((age - RISE - hang - FALL) / BOUNCE, 0, 1)
    target.y += Math.sin(bounce * Math.PI) * 0.1
    return target
  }

  /** Throws the badges of the first `count` groups that are still inside, and takes back the others. */
  const throwUpTo = (count: number, time: number, still: boolean, portrait: boolean) => {
    const next = badges.filter((badge) => badge.group < count && badge.start === null)
    const groups = [...new Set(next.map((badge) => badge.group))]

    // Only the badges of the current line stay in the air. Those of the line before come down now.
    let first = time
    if (next.length && !still) {
      for (const badge of badges) {
        if (badge.start === null || time - badge.start > RISE + badge.hang) continue
        badge.start = Math.min(badge.start, time)
        badge.hang = Math.max(0, time - badge.start - RISE)
        first = time + CLEARING
      }
    }

    // Without a bubble to clear, several eruptions follow each other lower down.
    const many = groups.length > 1
    const height = portrait && !many ? PORTRAIT_TOP : TOP - (many ? 0.6 : 0)
    for (const badge of next) {
      badge.top.y = height - Math.abs(badge.order - 2) * 0.14
      badge.hang = many ? SHORT_HANG : HANG
      badge.start = still
        ? -Infinity
        : first + groups.indexOf(badge.group) * NEXT_ERUPTION + badge.order * (many ? SHORT_GAP : GAP)
      if (!still && badge.order === 0) eruptions[badge.group] = badge.start
    }
    for (const badge of badges) if (badge.group >= count) badge.start = null
  }

  const update = (time: number, camera: Object3D, still: boolean) => {
    badges.forEach((badge, i) => {
      const { mesh, heat, start, hang, land, pose, axis } = badge
      const landed = RISE + hang + FALL
      const age = start === null ? -1 : time - start
      mesh.visible = age >= 0

      for (let k = 0; k < PUFFS; k++) {
        // Each puff starts where the badge was, and rises from there.
        const life = (((age / PUFF_SECONDS + k / PUFFS) % 1) + 1) % 1
        const born = age - life * PUFF_SECONDS
        // None from the time in the air, where they would cover the logos.
        const alive = !still && age >= 0 && born >= 0 && (born < RISE * 0.7 || born > RISE + hang)
        if (alive) {
          positionAt(badge, born, place)
          const resting = born > landed
          place.y += life * (resting ? 0.34 : 0.2) + (resting ? 0.09 : 0)
          place.x += Math.sin(life * 5 + i + k) * 0.03
          place.z -= 0.08
          const size = resting ? 0.028 : 0.055
          put(i * PUFFS + k, place, size * Math.sin(Math.PI * Math.sqrt(life)) * (0.7 + noise(k + i) * 0.6))
        } else put(i * PUFFS + k, land, 0)
      }
      if (!mesh.visible) return

      if (still || age > landed + BOUNCE) {
        mesh.position.copy(land)
        mesh.quaternion.copy(pose)
        mesh.scale.setScalar(1)
      } else {
        positionAt(badge, age, mesh.position)
        const rise = MathUtils.clamp(age / RISE, 0, 1)
        const fall = MathUtils.clamp((age - RISE - hang) / FALL, 0, 1)
        mesh.scale.setScalar(MathUtils.lerp(0.4, AIR_SCALE, MathUtils.smoothstep(rise, 0, 1)) + (1 - AIR_SCALE) * MathUtils.smoothstep(fall, 0, 1))
        // Sway while it waits, so the thickness shows.
        facing.copy(camera.quaternion).multiply(spin.setFromAxisAngle(spinAxis.set(0, 1, 0), Math.sin(age * 1.7 + i) * 0.4))
        mesh.quaternion.copy(facing).slerp(pose, MathUtils.smoothstep(fall, 0, 1))
        const turns = (1 - rise) ** 2 * 2 - fall * (2 - fall)
        mesh.quaternion.multiply(spin.setFromAxisAngle(axis, turns * Math.PI * 2))
      }
      const cold = 0.42 + (still ? 0 : Math.sin(time * 1.6 + i * 2) * 0.14)
      heat.value = still ? cold : MathUtils.lerp(1, cold, MathUtils.smoothstep(age, 0.3, landed + 2))
    })

    eruptions.forEach((start, group) => {
      for (let k = 0; k < DROPS; k++) {
        const seed = group * 50 + k
        const age = time - start - noise(seed) * 0.5
        const alive = age > 0 && age < DROP_SECONDS
        const angle = noise(seed + 0.2) * Math.PI * 2
        const speed = 0.3 + noise(seed + 0.4) * 0.9
        place.set(Math.cos(angle) * speed, 2.2 + noise(seed + 0.6) * 1.6, Math.sin(angle) * speed)
        if (alive) place.multiplyScalar(age).add(CRATER).y -= (GRAVITY / 2) * age * age
        put(smokeCount + seed - group * 50 + group * DROPS, place, alive ? (0.03 + noise(seed + 0.8) * 0.045) * (1 - (age / DROP_SECONDS) ** 2) : 0)
      }
    })
    bits.instanceMatrix.needsUpdate = true
  }

  return { badges, bits, throwUpTo, update }
}

interface Props {
  /** The islands, to find the ground where each badge lands. */
  world: Object3D
  reducedMotion: boolean
}

/** With each line of Brasa the volcano throws out the badges of those skills. They stay on the island, a little burnt. */
export function Badges({ world, reducedMotion }: Props) {
  const { told, total, done } = useDialog(VOLCANO_PATH)
  const here = useSceneStore((state) => state.status === 'ready' && state.arrivedPath === VOLCANO_PATH)
  const { badges, bits, throwUpTo, update } = useMemo(() => createBadges(world), [world])
  const time = useRef(0)
  const thrown = useRef(0)

  useFrame(({ camera, size }, delta) => {
    time.current += Math.min(delta, 0.1)
    const count = done ? total : told + 1
    if (here && count !== thrown.current) {
      thrown.current = count
      throwUpTo(count, time.current, reducedMotion, size.width < size.height)
    }
    if (thrown.current) update(time.current, camera, reducedMotion)
  })

  return (
    <>
      {badges.map(({ mesh }) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      <primitive object={bits} />
    </>
  )
}
