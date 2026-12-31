import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { MathUtils, Vector3, type Camera } from 'three/webgpu'
import { ABOUT_PATH } from '../content/islands'
import { sansonLines } from '../content/sanson'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { createDreams } from './dreams'
import { Hint } from './Hint'
import { raycastFirst } from './raycastFirst'
import type { SansonPieces } from './sansonPieces'
import { DRAG_LIMIT } from './useLeaveIsland'

const DREAM_MS = 6000
const AWAKE_MS = 3500

/** In world units: the top of the sleeping head, and the middle of the cloud. */
const FOREHEAD = new Vector3(-7.6, 1.6, -2.3)
const CLOUD = new Vector3(-6.5, 2.45, -2.2)
/** How far the head comes up, back and leans, as in scripts/sanson.py, which bakes the light of that pose. */
const LIFT = 0.42
const BACK = 0.08
const LEAN = -0.06
/** How the tail turns around its base to stand up, also as in the script. */
const TAIL_UP = { x: -1.5, z: -0.7 }
/** How far the tail swings, in radians, and how fast. */
const WAG = 0.24
const WAG_SPEED = 11
/** The furthest the head turns to follow the visitor, in radians. */
const TURN = 0.25
/** Where the face points while it sleeps, around the vertical axis. */
const FACING = 0.2
/** Blinks, in seconds after waking up. */
const BLINKS = [1.1, 1.4, 2.6]
const BLINK_SECONDS = 0.16

const skull = new Vector3()

interface Mood {
  /** The dream on screen, from 0, or null. */
  dream: number | null
  awake: boolean
  /** Sansón can be clicked and has nothing on screen. */
  snoring: boolean
}

function createMotion(pieces: SansonPieces) {
  const { head, neck, leftEar, rightEar, lids, closedMouth, eyes, mouth, tongue, tail, raisedTail } = pieces
  const { cloud, bubbles, snore, update } = createDreams()
  bubbles.forEach((bubble, i) => {
    bubble.position.lerpVectors(FOREHEAD, CLOUD, [0.03, 0.16, 0.33][i])
    bubble.position.y += [0, 0.08, 0.12][i]
  })
  snore.group.position.copy(FOREHEAD)
  const state = {
    time: 0, up: 0, open: 0, awakeFor: 0, turn: 0, ear: 0, snore: 0,
    /** Seconds since the last click. At the start, long enough for the ears to rest. */
    twitch: 10,
  }

  /** The ears answer every click. */
  const twitch = () => {
    state.twitch = 0
  }

  const animate = (delta: number, camera: Camera, { dream, awake, snoring }: Mood, still: boolean) => {
    const step = Math.min(delta, 0.1)
    state.time += step
    const move = (value: number, goal: number, seconds: number) =>
      still ? goal : value + MathUtils.clamp(goal - value, -step / seconds, step / seconds)

    // It opens its eyes once the head is on its way up, and lets the head sink only when they are almost closed.
    state.up = move(state.up, awake || state.open > 0.3 ? 1 : 0, awake ? 0.45 : 1.1)
    state.open = move(state.open, awake && state.up > 0.4 ? 1 : 0, awake ? 0.14 : 0.7)
    if (still) state.up = state.open = awake ? 1 : 0
    state.awakeFor = awake ? state.awakeFor + step : 0
    const up = MathUtils.smoothstep(state.up, 0, 1)
    head.position.set(neck.x, neck.y + up * LIFT, neck.z - up * BACK)
    head.parent!.getWorldPosition(skull).add(neck)
    const towards = Math.atan2(camera.position.x - skull.x, camera.position.z - skull.z) - FACING
    const turn = MathUtils.clamp(MathUtils.euclideanModulo(towards + Math.PI, Math.PI * 2) - Math.PI, -TURN, TURN)
    state.turn = still ? turn : MathUtils.damp(state.turn, turn, 5, step)
    head.rotation.set(up * LEAN, up * state.turn, 0)

    const blink = still ? 0 : Math.max(...BLINKS.map((at) => 1 - Math.abs((state.awakeFor - at) / BLINK_SECONDS) * 2))
    const open = state.open * (1 - MathUtils.clamp(blink, 0, 1))
    for (const lid of lids) lid.visible = open <= 0.12
    for (const eye of eyes) {
      eye.visible = open > 0.12
      eye.scale.set(1, Math.max(open, 0.001), 1)
    }

    // The mouth opens as the head comes up, and then it pants.
    closedMouth.visible = up < 0.3
    mouth.visible = tongue.visible = up >= 0.3
    const gape = MathUtils.smoothstep(up, 0.3, 1)
    const pant = still ? 0 : Math.sin(state.time * WAG_SPEED) * 0.07
    mouth.scale.setScalar(Math.max(gape, 0.001))
    tongue.scale.set(gape || 0.001, gape * (1 + pant) || 0.001, gape * (1 + pant) || 0.001)

    const wag = still ? 0 : Math.sin(state.time * WAG_SPEED) * WAG * up
    for (const each of [tail, raisedTail]) each.rotation.set(up * TAIL_UP.x, 0, up * TAIL_UP.z + wag, 'ZYX')
    tail.visible = up < 0.5
    raisedTail.visible = up >= 0.5

    state.twitch += step
    const flick = still ? 0 : Math.abs(Math.sin(state.twitch * 24)) * Math.exp(-state.twitch * 6) * 0.3
    state.ear = MathUtils.damp(state.ear, flick + up * 0.08, 40, step)
    leftEar.rotation.z = -state.ear
    rightEar.rotation.z = state.ear * 0.6

    update(step, dream, awake, still)
    cloud.position.copy(CLOUD)
    cloud.position.y += still ? 0 : Math.sin(state.time * 1.3) * 0.025
    cloud.quaternion.copy(camera.quaternion)
    state.snore = move(state.snore, snoring && state.up === 0 ? 1 : 0, 0.4)
    // The first frames draw the letters very small, so their shader is ready.
    snore.group.visible = state.snore > 0 || state.time < 0.2
    snore.group.quaternion.copy(camera.quaternion)
    snore.update(state.time, state.snore, still)
  }

  return { cloud, bubbles, snore: snore.group, twitch, animate }
}

interface Props {
  pieces: SansonPieces
  reducedMotion: boolean
}

/** Sansón, the golden retriever of Sobre mí. Each click shows one of its dreams, and the last one wakes it up. */
export function Sanson({ pieces, reducedMotion }: Props) {
  const { done } = useDialog(ABOUT_PATH)
  const here = useSceneStore((state) => state.status === 'ready' && state.arrivedPath === ABOUT_PATH)
  const clicks = useSceneStore((state) => state.sansonStep)
  const active = useSceneStore((state) => state.sansonActive)
  const pokeSanson = useSceneStore((state) => state.pokeSanson)
  const calmSanson = useSceneStore((state) => state.calmSanson)
  const resetSanson = useSceneStore((state) => state.resetSanson)
  const [hovered, setHovered] = useState(false)
  const { cloud, bubbles, snore, twitch, animate } = useMemo(() => createMotion(pieces), [pieces])
  // Sebas talks first.
  const clickable = here && done
  const awake = active && clicks === sansonLines.length
  const pointed = hovered && clickable && !awake
  useCursor(pointed)

  useEffect(() => {
    if (!clickable) return
    return resetSanson
  }, [clickable, resetSanson])

  useEffect(() => {
    if (!active) return
    const timer = setTimeout(calmSanson, awake ? AWAKE_MS : DREAM_MS)
    return () => clearTimeout(timer)
  }, [active, awake, clicks, calmSanson])

  useFrame(({ camera }, delta) => {
    const dream = active && !awake ? clicks - 1 : null
    animate(delta, camera, { dream, awake, snoring: clickable && !active }, reducedMotion)
  })

  return (
    <>
      <primitive object={cloud} />
      <primitive object={snore} />
      {bubbles.map((bubble) => (
        <primitive key={bubble.uuid} object={bubble} />
      ))}
      {clickable && (
        <mesh
          visible={false}
          position={[-6.7, 0.8, -2.65]}
          scale={[1.8, 0.95, 1.05]}
          raycast={raycastFirst}
          onPointerOver={(event) => {
            event.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
          onClick={(event) => {
            event.stopPropagation()
            if (event.delta > DRAG_LIMIT || awake) return
            twitch()
            pokeSanson()
          }}
        >
          <sphereGeometry args={[1, 24, 16]} />
        </mesh>
      )}
      {pointed && !active && <Hint position={[-5.7, 1.75, -2.7]}>¿Qué estará soñando Sansón?</Hint>}
    </>
  )
}
