import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { MathUtils, Vector3, type Camera } from 'three/webgpu'
import { catLines } from '../content/cat'
import { ABOUT_PATH } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import type { CatPieces } from './catPieces'
import { createDreams } from './dreams'
import { Hint } from './Hint'
import { DRAG_LIMIT } from './useLeaveIsland'
import { raycastFirst } from './raycastFirst'

const DREAM_MS = 6000
const AWAKE_MS = 3500

/** In world units: the top of the sleeping head, and the middle of the cloud. */
const FOREHEAD = new Vector3(-7.35, 1.5, -2.3)
const CLOUD = new Vector3(-6.5, 2.3, -2.2)
/** How far the head comes up and leans back. More would open a gap at the neck. */
const LIFT = 0.1
const LEAN = -0.1
/** The furthest the head turns to follow the visitor, in radians. */
const TURN = 0.22
/** Where the face points while it sleeps, around the vertical axis. */
const FACING = -0.17
/** Blinks, in seconds after waking up. */
const BLINKS = [1.1, 1.4, 2.6]
const BLINK_SECONDS = 0.16

const skull = new Vector3()

interface Mood {
  /** The dream on screen, from 0, or null. */
  dream: number | null
  awake: boolean
  /** The cat can be clicked and has nothing on screen. */
  snoring: boolean
}

function createMotion({ head, neck, leftEar, rightEar, leftLid, rightLid, eyes, brows }: CatPieces) {
  const { cloud, bubbles, snore, update } = createDreams()
  bubbles.forEach((bubble, i) => {
    bubble.position.lerpVectors(FOREHEAD, CLOUD, [0.03, 0.16, 0.33][i])
    bubble.position.y += [0, 0.08, 0.12][i]
  })
  snore.group.position.copy(FOREHEAD)
  const state = {
    time: 0, up: 0, open: 0, awakeFor: 0, turn: 0, ear: 0, snore: 0, frames: 0,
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
    head.position.copy(neck)
    head.position.y += up * LIFT
    head.parent!.getWorldPosition(skull).add(neck)
    const towards = Math.atan2(camera.position.x - skull.x, camera.position.z - skull.z) - FACING
    const turn = MathUtils.clamp(MathUtils.euclideanModulo(towards + Math.PI, Math.PI * 2) - Math.PI, -TURN, TURN)
    state.turn = still ? turn : MathUtils.damp(state.turn, turn, 5, step)
    head.rotation.set(up * LEAN, up * state.turn, 0)

    const blink = still ? 0 : Math.max(...BLINKS.map((at) => 1 - Math.abs((state.awakeFor - at) / BLINK_SECONDS) * 2))
    const open = state.open * (1 - MathUtils.clamp(blink, 0, 1))
    const warming = state.frames++ < 3
    leftLid.visible = rightLid.visible = open <= 0.12
    for (const eye of eyes) {
      eye.visible = open > 0.12 || warming
      eye.scale.set(1, Math.max(open, 0.001), 1)
    }
    for (const brow of brows) {
      brow.visible = up > 0 || warming
      brow.scale.setScalar(Math.max(up, 0.001))
    }

    state.twitch += step
    const flick = still ? 0 : Math.sin(state.twitch * 34) * Math.exp(-state.twitch * 6) * 0.45
    state.ear = MathUtils.damp(state.ear, flick, 40, step)
    leftEar.rotation.z = state.ear
    rightEar.rotation.z = -state.ear * 0.5

    update(step, dream, awake, still)
    cloud.position.copy(CLOUD)
    cloud.position.y += still ? 0 : Math.sin(state.time * 1.3) * 0.025
    cloud.quaternion.copy(camera.quaternion)
    state.snore = move(state.snore, snoring && state.up === 0 ? 1 : 0, 0.4)
    snore.group.visible = state.snore > 0 || warming
    snore.group.quaternion.copy(camera.quaternion)
    snore.update(state.time, state.snore, still)
  }

  return { cloud, bubbles, snore: snore.group, twitch, animate }
}

interface Props {
  pieces: CatPieces
  reducedMotion: boolean
}

/** The giant cat of Sobre mí. Each click shows one of its dreams, and the last one wakes it up. */
export function Cat({ pieces, reducedMotion }: Props) {
  const { done } = useDialog(ABOUT_PATH)
  const here = useSceneStore((state) => state.status === 'ready' && state.arrivedPath === ABOUT_PATH)
  const clicks = useSceneStore((state) => state.catStep)
  const active = useSceneStore((state) => state.catActive)
  const pokeCat = useSceneStore((state) => state.pokeCat)
  const calmCat = useSceneStore((state) => state.calmCat)
  const resetCat = useSceneStore((state) => state.resetCat)
  const [hovered, setHovered] = useState(false)
  const { cloud, bubbles, snore, twitch, animate } = useMemo(() => createMotion(pieces), [pieces])
  // Sebas talks first.
  const clickable = here && done
  const awake = active && clicks === catLines.length
  const pointed = hovered && clickable && !awake
  useCursor(pointed)

  useEffect(() => {
    if (!clickable) return
    return resetCat
  }, [clickable, resetCat])

  useEffect(() => {
    if (!active) return
    const timer = setTimeout(calmCat, awake ? AWAKE_MS : DREAM_MS)
    return () => clearTimeout(timer)
  }, [active, awake, clicks, calmCat])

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
          position={[-6.6, 0.75, -2.85]}
          scale={[1.5, 0.85, 1.05]}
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
            pokeCat()
          }}
        >
          <sphereGeometry args={[1, 24, 16]} />
        </mesh>
      )}
      {pointed && !active && <Hint position={[-5.5, 1.7, -2.6]}>¿Qué estará soñando?</Hint>}
    </>
  )
}
