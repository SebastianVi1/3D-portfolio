import { CameraControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ComponentRef } from 'react'
import { useLocation } from 'react-router'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three/webgpu'
import { HOME_PATH, type Island } from '../content/islands'

const HOME_POSITION = new Vector3(0, 18, 13.5)
const HOME_TARGET = new Vector3(0, 0.3, 0)
/** Narrow screens need a wider lens and more distance to fit the islands. */
const PORTRAIT_FOV = 66
const PORTRAIT_DISTANCE = 1.5
const FLIGHT_SECONDS = 1.6
/** Radians per second that the world turns on the home page until the visitor takes over. */
const IDLE_SPIN = 0.0367

interface Flight {
  progress: number
  lift: number
  fromPosition: Vector3
  fromTarget: Vector3
  toPosition: Vector3
  toTarget: Vector3
}

interface Props {
  places: { island: Island; anchor: Vector3 }[]
  reducedMotion: boolean
}

/** Moves the camera to the island of the current page. The URL decides where it goes. */
export function CameraRig({ places, reducedMotion }: Props) {
  const controls = useRef<ComponentRef<typeof CameraControls>>(null)
  const flight = useRef<Flight | null>(null)
  const idle = useRef(true)
  const placed = useRef(false)
  const get = useThree((state) => state.get)
  const portrait = useThree((state) => state.size.width < state.size.height)
  // `key` also changes when the visitor picks the current page again, which returns the camera.
  const { pathname, key } = useLocation()

  useEffect(() => {
    const camera = get().camera as PerspectiveCamera
    camera.fov = portrait ? PORTRAIT_FOV : 38
    camera.updateProjectionMatrix()
  }, [get, portrait])

  useEffect(() => {
    const current = controls.current
    if (!current) return
    const place = pathname === HOME_PATH ? undefined : places.find(({ island }) => island.path === pathname)
    const toTarget = place ? place.anchor.clone() : HOME_TARGET.clone()
    const offset = place ? new Vector3(...place.island.view) : HOME_POSITION.clone().sub(HOME_TARGET)
    if (portrait) offset.multiplyScalar(PORTRAIT_DISTANCE)
    const toPosition = toTarget.clone().add(offset)

    if (!placed.current || reducedMotion) {
      placed.current = true
      flight.current = null
      void current.setLookAt(...toPosition.toArray(), ...toTarget.toArray(), false)
      return
    }
    const fromPosition = current.getPosition(new Vector3())
    const fromTarget = current.getTarget(new Vector3())
    flight.current = {
      progress: 0,
      // Rise on long trips between islands so the camera clears the lighthouse and the volcano.
      lift: Math.min(fromTarget.distanceTo(toTarget) * 0.25, 3),
      fromPosition,
      fromTarget,
      toPosition,
      toTarget,
    }
  }, [pathname, key, places, portrait, reducedMotion])

  useEffect(() => {
    const current = controls.current
    if (!current) return
    const takeOver = () => {
      flight.current = null
      idle.current = false
    }
    current.addEventListener('controlstart', takeOver)
    return () => current.removeEventListener('controlstart', takeOver)
  }, [])

  useFrame((_, delta) => {
    const current = controls.current
    if (!current) return
    const trip = flight.current
    if (trip) {
      trip.progress = Math.min(1, trip.progress + Math.min(delta, 0.1) / FLIGHT_SECONDS)
      const eased = MathUtils.smoothstep(trip.progress, 0, 1)
      const position = trip.fromPosition.clone().lerp(trip.toPosition, eased)
      position.y += Math.sin(Math.PI * eased) * trip.lift
      const target = trip.fromTarget.clone().lerp(trip.toTarget, eased)
      void current.setLookAt(...position.toArray(), ...target.toArray(), false)
      if (trip.progress === 1) flight.current = null
    } else if (idle.current && !reducedMotion && pathname === HOME_PATH) {
      void current.rotate(-IDLE_SPIN * delta, 0, false)
    }
  })

  return (
    <CameraControls ref={controls} makeDefault minDistance={4} maxDistance={34} minPolarAngle={0.35} maxPolarAngle={1.42} />
  )
}
