import type { CameraControlsImpl } from '@react-three/drei/core/CameraControls'
import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { MathUtils, Vector3, type Group, type PerspectiveCamera } from 'three/webgpu'
import { HOME_PATH } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { createBasket, createFlame, EYES, RIDE_PITCH, RIDE_SECONDS, rideAt, STILL_SECONDS, STILL_VIEWS, stillAt } from './balloonRide'
import type { BalloonInWorld } from './createWorld'
import { Hint } from './Hint'
import { DRAG_LIMIT } from './useLeaveIsland'
import { lensFor } from './lens'
import { raycastFirst } from './raycastFirst'

const BOARDING_SECONDS = 2
/** The cloud needs this long to cover the screen. Keep it over the transition in Home.tsx. */
const CLOUD_SECONDS = 0.45
/** Where the camera meets the balloon, from its middle. */
const MEETING = new Vector3(1.4, -0.9, 3.4)
/** A wider lens than the map, to see the horizon and the nearest island at once. */
const RIDE_FOV = 55
/** How far the visitor can turn the head, in radians. Higher up the missing balloon would show. */
const TURN_LIMIT = 1.9
const PITCH_LIMIT = { down: -0.45, up: 0.42 }
/** The lens of phones sees more of the basket, so it hangs lower. */
const PORTRAIT_LOWER = 0.26
const TURN_PER_PIXEL = 0.004
/** After the ride the balloon shows up once the camera is this far from it. */
const CLEAR_DISTANCE = 4

interface Props {
  balloon: BalloonInWorld
  reducedMotion: boolean
}

/** A click on the balloon takes the visitor for a ride around the archipelago. */
export function Balloon({ balloon, reducedMotion }: Props) {
  const { pathname } = useLocation()
  const introduced = useDialog(HOME_PATH).done
  const ready = useSceneStore((state) => state.status === 'ready' && state.opening === 'done')
  const stage = useSceneStore((state) => state.balloon)
  const setStage = useSceneStore((state) => state.setBalloon)
  const canvas = useThree((state) => state.gl.domElement)
  const portrait = useThree((state) => state.size.width < state.size.height)
  const onMap = pathname === HOME_PATH && introduced && ready
  const [hovered, setHovered] = useState(false)
  const pointed = hovered && onMap && stage === 'home'
  useCursor(pointed)

  const basket = useMemo(() => createBasket(), [])
  const flame = useMemo(() => createFlame(), [])
  const target = useRef<Group>(null)
  const ride = useRef({
    time: 0, start: new Vector3(), eyes: new Vector3(), from: new Vector3(), fromTarget: new Vector3(),
    heading: 0, turn: 0, pitch: 0, hidden: false,
  })

  // Another page ends the ride.
  useEffect(() => {
    if (!onMap) setStage('home')
  }, [onMap, setStage])

  useEffect(() => {
    ride.current.time = 0
    if (stage !== 'riding') return
    ride.current.start.copy(balloon.position).add(EYES)
    ride.current.turn = 0
    ride.current.pitch = 0
  }, [stage, balloon])

  useEffect(() => {
    if (stage !== 'riding') return
    // The camera controls are off during the ride, and give the finger back to the browser.
    canvas.style.setProperty('touch-action', 'none')
    let last: { id: number; x: number; y: number } | null = null
    const down = (event: PointerEvent) => {
      last ??= { id: event.pointerId, x: event.clientX, y: event.clientY }
    }
    const move = (event: PointerEvent) => {
      if (last?.id !== event.pointerId) return
      const { current } = ride
      current.turn = MathUtils.clamp(current.turn + (event.clientX - last.x) * TURN_PER_PIXEL, -TURN_LIMIT, TURN_LIMIT)
      current.pitch = MathUtils.clamp(current.pitch + (event.clientY - last.y) * TURN_PER_PIXEL, PITCH_LIMIT.down, PITCH_LIMIT.up)
      last = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }
    const up = (event: PointerEvent) => {
      if (last?.id === event.pointerId) last = null
    }
    canvas.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [stage, canvas])

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.1)
    const camera = state.camera as PerspectiveCamera
    const controls = state.controls as CameraControlsImpl | null
    const { current } = ride
    const riding = stage === 'riding'
    if (!controls) return

    const lens = riding && !portrait ? RIDE_FOV : lensFor(portrait)
    if (camera.fov !== lens) {
      camera.fov = reducedMotion || Math.abs(camera.fov - lens) < 0.05 ? lens : MathUtils.damp(camera.fov, lens, riding ? 30 : 4, step)
      camera.updateProjectionMatrix()
    }

    // The basket goes where the camera was drawn, or it would tremble. After the ride it stays behind and drops.
    if (!riding) basket.drop(reducedMotion ? 1 : step)
    // The first frame of the ride still has the camera outside.
    else if (current.time > 0) basket.carry(camera.position, current.heading, reducedMotion ? 0 : current.time, portrait ? PORTRAIT_LOWER : 0)

    flame.burn(stage === 'boarding' || stage === 'cloud', balloon.position, current.time)
    target.current?.position.copy(balloon.position)

    if (stage === 'home') {
      if (current.hidden && (reducedMotion || camera.position.distanceTo(balloon.position) > CLEAR_DISTANCE)) {
        current.hidden = false
        balloon.show(true)
      }
      // It flies home on its own.
      balloon.comeHome(step)
      return
    }

    if (stage === 'boarding' || stage === 'cloud') {
      if (stage === 'boarding' && current.time === 0) {
        controls.getPosition(current.from)
        controls.getTarget(current.fromTarget)
      }
      current.time += step
      const share = stage === 'cloud' ? 1 : MathUtils.smoothstep(current.time / BOARDING_SECONDS, 0, 1)
      const meeting = balloon.position.clone().add(MEETING)
      // Down in front of the balloon first, so the camera does not go through it.
      const bend = new Vector3(meeting.x, MathUtils.lerp(meeting.y, current.from.y, 0.35), meeting.z + 4)
      const position = current.from.clone().lerp(bend, share).lerp(bend.lerp(meeting, share), share)
      const look = current.fromTarget.clone().lerp(balloon.position.clone().setY(balloon.position.y - 0.4), Math.min(1, share * 1.3))
      void controls.setLookAt(...position.toArray(), ...look.toArray(), false)
      if (stage === 'boarding' && current.time >= BOARDING_SECONDS) setStage('cloud')
      if (stage === 'cloud' && current.time >= CLOUD_SECONDS) setStage('riding')
      return
    }

    if (!current.hidden) {
      current.hidden = true
      balloon.show(false)
    }
    current.time += step
    const { time, eyes } = current
    const view = Math.floor(time / STILL_SECONDS)
    if (reducedMotion) stillAt(view, eyes)
    else {
      rideAt(time, current.start, eyes)
      // Its shadow follows on the water.
      balloon.move(eyes.clone().sub(current.start))
    }
    current.heading = Math.atan2(eyes.x, eyes.z)
    const yaw = current.heading + current.turn
    const pitch = RIDE_PITCH + current.pitch
    const flat = Math.cos(pitch) * 8
    void controls.setLookAt(
      eyes.x, eyes.y, eyes.z,
      eyes.x - Math.sin(yaw) * flat, eyes.y + Math.sin(pitch) * 8, eyes.z - Math.cos(yaw) * flat,
      false,
    )
    if (reducedMotion ? view >= STILL_VIEWS : time >= RIDE_SECONDS) setStage('home')
  })

  return (
    <>
      <primitive object={basket.root} />
      <primitive object={flame.root} />
      <group ref={target}>
        {onMap && stage === 'home' && (
          <mesh
            visible={false}
            position={[0, -0.5, 0]}
            raycast={raycastFirst}
            onPointerOver={(event) => {
              event.stopPropagation()
              setHovered(true)
            }}
            onPointerOut={() => setHovered(false)}
            onClick={(event) => {
              event.stopPropagation()
              // Not while it is still on its way home.
              if (event.delta > DRAG_LIMIT || balloon.drift.length() > 0.5) return
              setHovered(false)
              setStage(reducedMotion ? 'riding' : 'boarding')
            }}
          >
            <cylinderGeometry args={[0.8, 0.45, 2.6, 12]} />
          </mesh>
        )}
        {pointed && <Hint position={[0, 1.1, 0]}>Subir al globo</Hint>}
      </group>
    </>
  )
}
