import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { vec3 } from 'three/tsl'
import { IcosahedronGeometry, InstancedMesh, MathUtils, MeshBasicNodeMaterial, Object3D } from 'three/webgpu'
import { flags as contents } from '../content/flags'
import { EXPERIENCE_PATH } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { noise } from './cloudName'
import { purpleShadow, type FlagPiece } from './flagPieces'
import { Hint } from './Hint'
import { DRAG_LIMIT } from './useLeaveIsland'
import { byNight } from './night'
import { raycastFirst } from './raycastFirst'

/** Seconds. A flag falls, and then shakes until it is still. */
const FALL = 0.32
const SETTLE = 0.4
/** Between two flags of the same line. */
const GAP = 0.24
const DROP_HEIGHT = 1.5
/** The puff of snow of each flag. */
const PUFFS = 9
const PUFF_SECONDS = 0.8
/** How far the loose end of the cloth moves: in the breeze, and just after landing or a click. */
const BREEZE = 0.018
const GUST = 0.1
const STORY_MS = 6000

function createMotion(pieces: FlagPiece[]) {
  const material = new MeshBasicNodeMaterial()
  material.colorNode = byNight(vec3(1, 1, 1))
  const snow = new InstancedMesh(new IcosahedronGeometry(1, 1), material, pieces.length * PUFFS)
  snow.frustumCulled = false
  const dummy = new Object3D()
  const state = pieces.map((piece, i) => ({
    ...piece,
    line: contents[i].line,
    /** When it starts to fall, or null while it is not planted. */
    start: null as number | null,
    /** When the last gust of wind started. */
    gust: -Infinity,
  }))
  let time = 0
  let before = 0

  /**
   * Plants the flags of the first `lines` lines, and takes back the others.
   * `skipped` means that nobody waits for the ones that are still to fall, so they all fall now.
   */
  const plant = (lines: number, animated: boolean, skipped: boolean) => {
    // Cima starts again, so the flag of the first line has to land again too.
    if (lines < before && !skipped) for (const flag of state) flag.start = null
    before = lines
    let order = 0
    for (const flag of state) {
      if (flag.line >= lines) flag.start = null
      else if (flag.start === null) flag.start = animated ? time + (skipped ? 0 : order++ * GAP) : -Infinity
      else if (skipped) flag.start = Math.min(flag.start, time)
    }
  }
  /** Every flag of the first `lines` lines has landed. */
  const landed = (lines: number) =>
    state.every(({ line, start }) => line >= lines || (start !== null && time > start + FALL + SETTLE))

  const blow = (index: number) => {
    state[index].gust = time
  }

  const update = (delta: number, still: boolean) => {
    time += delta
    state.forEach(({ flag, place, wave, start, gust }, i) => {
      const age = start === null ? -1 : time - start
      const fall = MathUtils.clamp(age / FALL, 0, 1)
      const since = age - FALL
      flag.visible = age >= 0
      flag.position.copy(place)
      flag.position.y += (1 - fall * fall) * DROP_HEIGHT
      flag.rotation.z = since > 0 && since < 2 ? Math.sin(since * 26) * Math.exp(-since * 7) * 0.16 : 0
      if (flag.visible && !still) wave(time + i, BREEZE + GUST * Math.exp(-Math.max(0, Math.min(since, time - gust)) * 1.4))
      if (i === 1) purpleShadow.value = still ? Number(flag.visible) : MathUtils.smoothstep(age, 0, FALL)

      const life = MathUtils.clamp(since / PUFF_SECONDS, 0, 1)
      for (let k = 0; k < PUFFS; k++) {
        const seed = i * PUFFS + k
        const angle = (k / PUFFS + noise(seed) * 0.1) * Math.PI * 2
        const away = Math.sqrt(life) * (0.16 + noise(seed + 0.3) * 0.2)
        dummy.position.copy(place)
        dummy.position.x += Math.cos(angle) * away
        dummy.position.z += Math.sin(angle) * away
        dummy.position.y += 0.05 + Math.sin(life * Math.PI) * 0.16 * noise(seed + 0.6)
        dummy.scale.setScalar(still ? 0 : Math.sin(Math.PI * Math.sqrt(life)) * (0.05 + noise(seed + 0.8) * 0.04))
        dummy.updateMatrix()
        snow.setMatrixAt(seed, dummy.matrix)
      }
    })
    snow.instanceMatrix.needsUpdate = true
  }

  return { snow, plant, landed, blow, update }
}

interface Props {
  pieces: FlagPiece[]
  reducedMotion: boolean
}

/** The flags on the mountain of Experiencia. They land with each line of Cima, and a click on one tells its story. */
export function Flags({ pieces, reducedMotion }: Props) {
  const { told, total, done, looking } = useDialog(EXPERIENCE_PATH)
  const here = useSceneStore((state) => state.status === 'ready' && state.arrivedPath === EXPERIENCE_PATH)
  const climbed = useSceneStore((state) => state.climbed)
  const setClimbed = useSceneStore((state) => state.setClimbed)
  const setStory = useSceneStore((state) => state.setFlagStory)
  const story = useSceneStore((state) => state.flagStory)
  const [hovered, setHovered] = useState<number | null>(null)
  const { snow, plant, landed, blow, update } = useMemo(() => createMotion(pieces), [pieces])
  // Cima talks first.
  const clickable = here && done
  const pointed = clickable ? hovered : null
  useCursor(pointed !== null)

  useEffect(() => {
    if (!clickable) return
    return () => setStory(null)
  }, [clickable, setStory])

  useEffect(() => {
    if (story === null) return
    const timer = setTimeout(() => setStory(null), STORY_MS)
    return () => clearTimeout(timer)
  }, [story, setStory])

  useFrame((_, delta) => {
    const watching = here && looking
    const lines = reducedMotion || done ? total : watching ? told + 1 : climbed
    plant(lines, !reducedMotion, !watching)
    update(Math.min(delta, 0.1), reducedMotion)
    if (watching && landed(lines)) setClimbed(lines)
  })

  return (
    <>
      <primitive object={snow} />
      {clickable && pieces.map(({ place, height }, i) => (
        <mesh
          key={contents[i].story}
          visible={false}
          position={[place.x + height * 0.2, place.y + height * 0.55, place.z]}
          scale={[height * 0.65, height * 1.1, 0.3]}
          raycast={raycastFirst}
          onPointerOver={(event) => {
            event.stopPropagation()
            setHovered(i)
          }}
          onPointerOut={() => setHovered((current) => (current === i ? null : current))}
          onClick={(event) => {
            event.stopPropagation()
            if (event.delta > DRAG_LIMIT) return
            blow(i)
            setStory(i)
          }}
        >
          <boxGeometry />
        </mesh>
      ))}
      {pointed !== null && pointed !== story && (
        <Hint position={[pieces[pointed].place.x, pieces[pointed].place.y + pieces[pointed].height + 0.12, pieces[pointed].place.z]}>
          ¿Qué bandera es esta?
        </Hint>
      )}
    </>
  )
}
