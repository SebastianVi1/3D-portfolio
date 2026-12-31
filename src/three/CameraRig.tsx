import { CameraControls } from '@react-three/drei/core/CameraControls'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ComponentRef } from 'react'
import { useLocation } from 'react-router'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three/webgpu'
import { EXPERIENCE_PATH, HOME_PATH, islands, PROJECTS_PATH, type Island } from '../content/islands'
import { placeBubble, placeBubbleBelow } from '../bubblePosition'
import { coveredArea, isSideLayout } from '../layout'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { lensFor } from './lens'
import { nameDistance, NAME_POSITION, OPENING_END } from './openingScript'
import { spotOf } from './spots'

const HOME_POSITION = new Vector3(0, 18, 13.5)
const HOME_TARGET = new Vector3(0, 0.3, 0)
/** Height above the ground that the camera looks at: about the chest of the character. */
const LOOK_HEIGHT = 0.45
/** Height above the ground that the speech bubble points at: just over the head. */
const BUBBLE_HEIGHT = 0.68
/** Narrow screens need more distance to fit the islands. */
const PORTRAIT_DISTANCE = 1.5
/** The page content takes up room, so step back a little. */
const PANEL_DISTANCE = 1.25
const HOME_DISTANCE = 1.15
export const FLIGHT_SECONDS = 1.6
/** Between Cima and the mountain, before and after each line. */
const LOOK_SECONDS = 0.6
/** More than the distance between what the camera looks at in those two views. */
const LOOK_REACH = 4
/** The way down from the opening scene. */
const DIVE_SECONDS = 2
/** On the way down the camera turns to the islands this much faster than it moves. */
const DIVE_TURN = 1.7
/** Radians per second that the world turns on the home page until the visitor takes over. */
const IDLE_SPIN = 0.0367

/**
 * The view of the whole mountain of Experiencia. From this side nothing hides a flag or Cima, on any screen.
 * Farther than 15 the labels of the islands would show.
 */
const MOUNTAIN_ANGLE = { side: MathUtils.degToRad(-20), up: MathUtils.degToRad(24) }
function mountainView(width: number, height: number) {
  const portrait = width < height
  const distance = portrait ? 14 : isSideLayout(width, height) && height >= 600 ? 10 : 12
  return {
    target: new Vector3(7, portrait ? 2 : 2.6, -2.4),
    offset: new Vector3().setFromSphericalCoords(distance, Math.PI / 2 - MOUNTAIN_ANGLE.up, MOUNTAIN_ANGLE.side),
  }
}

/**
 * The view of the big screen of Proyectos, with Tuerca next to it. While Tuerca talks it is farther away, so the bubble
 * fits beside the screen, or under it on phones.
 */
const SCREEN_ANGLE = { side: MathUtils.degToRad(-13), up: MathUtils.degToRad(22) }
function screenView(width: number, height: number, talking: boolean) {
  const side = isSideLayout(width, height)
  const distance = side ? (talking ? 9.2 : 6.6) : talking ? 9.3 : 8.3
  const right = side && talking ? 1.1 : 0.5
  return {
    target: new Vector3(6.1 + Math.cos(SCREEN_ANGLE.side) * right, 1.45, 3.8 - Math.sin(SCREEN_ANGLE.side) * right),
    offset: new Vector3().setFromSphericalCoords(distance, Math.PI / 2 - SCREEN_ANGLE.up, SCREEN_ANGLE.side),
  }
}

interface Flight {
  /** From 0 to 1. */
  progress: number
  dive: boolean
  seconds: number
  lift: number
  fromPosition: Vector3
  fromTarget: Vector3
  /** Camera position relative to the target. */
  offset: Vector3
  /** The island to visit, or undefined for the whole map. */
  island: Island | undefined
  /** A fixed place to look at, instead of the character. */
  target: Vector3 | undefined
}

/** The character keeps walking during the flight, so ask again on every frame. */
function targetOf(island: Island | undefined) {
  if (!island) return HOME_TARGET.clone()
  const target = spotOf(island).clone()
  target.x += island.aside ?? 0
  target.y += LOOK_HEIGHT
  return target
}

const head = new Vector3()

interface Props {
  reducedMotion: boolean
}

/** Moves the camera to the island of the current page. The URL decides where it goes. */
export function CameraRig({ reducedMotion }: Props) {
  const controls = useRef<ComponentRef<typeof CameraControls>>(null)
  const flight = useRef<Flight | null>(null)
  const idle = useRef(true)
  const placed = useRef(false)
  const lastPath = useRef<string | null>(null)
  const shift = useRef({ x: 0, y: 0, view: '' })
  const get = useThree((state) => state.get)
  const portrait = useThree((state) => state.size.width < state.size.height)
  // `key` also changes when the visitor picks the current page again, which returns the camera.
  const { pathname, key } = useLocation()
  const { done, sheetOpen, looking } = useDialog(pathname)
  /** The camera shows the mountain while its flags land, and once Cima has finished. */
  const onMountain = pathname === EXPERIENCE_PATH && (looking || done)
  /** The home page shows the map once the introduction is over. */
  const onMap = pathname === HOME_PATH && done
  const atScreen = pathname === PROJECTS_PATH
  const opening = useSceneStore((state) => state.opening)
  const inTheSky = opening === 'name'
  /** `Balloon` moves the camera during the ride. Afterwards it flies back to the map from here. */
  const riding = useSceneStore((state) => state.balloon !== 'home')
  const sansonActive = useSceneStore((state) => state.sansonActive)
  const flagStory = useSceneStore((state) => state.flagStory)
  const setOpening = useSceneStore((state) => state.setOpening)
  const nameTime = useRef(0)
  const setArrivedPath = useSceneStore((state) => state.setArrivedPath)

  useEffect(() => {
    const camera = get().camera as PerspectiveCamera
    camera.fov = lensFor(portrait)
    camera.updateProjectionMatrix()
  }, [get, portrait])

  useEffect(() => {
    const current = controls.current
    if (!current) return
    const island = onMap ? undefined : islands.find(({ path }) => path === pathname)
    const { width, height } = get().size
    const fixed = onMountain ? mountainView(width, height) : atScreen ? screenView(width, height, !done) : undefined
    const toTarget = fixed?.target ?? targetOf(island)
    const mapOffset = HOME_POSITION.clone().sub(HOME_TARGET).multiplyScalar(portrait ? PORTRAIT_DISTANCE : HOME_DISTANCE)
    const offset = fixed ? fixed.offset : island ? new Vector3(...island.view).multiplyScalar(portrait ? PORTRAIT_DISTANCE : PANEL_DISTANCE) : mapOffset

    // Start over the map, so its shaders are ready before the camera comes back from the opening scene.
    if (!placed.current && island?.path === HOME_PATH && !reducedMotion) {
      placed.current = true
      void current.setLookAt(...HOME_TARGET.clone().add(mapOffset).toArray(), ...HOME_TARGET.toArray(), false)
    }

    if (inTheSky) return
    if (riding) {
      flight.current = null
      return
    }
    const samePage = lastPath.current === pathname && (onMountain || atScreen || pathname === EXPERIENCE_PATH)
    lastPath.current = pathname

    if (!placed.current || reducedMotion) {
      placed.current = true
      flight.current = null
      void current.setLookAt(...toTarget.clone().add(offset).toArray(), ...toTarget.toArray(), false)
      setArrivedPath(island?.path ?? null)
      setOpening('done')
      return
    }
    setArrivedPath(null)
    const fromPosition = current.getPosition(new Vector3())
    const fromTarget = current.getTarget(new Vector3())
    // Not when the visitor skips the look during the flight from another island.
    const staying = samePage && fromTarget.distanceTo(toTarget) < LOOK_REACH
    const dive = fromPosition.y > NAME_POSITION.y / 2
    flight.current = {
      progress: 0,
      dive,
      seconds: dive ? DIVE_SECONDS : staying ? LOOK_SECONDS : FLIGHT_SECONDS,
      // Rise on long trips between islands so the camera clears the lighthouse and the volcano.
      lift: dive || staying ? 0 : Math.min(fromTarget.distanceTo(toTarget) * 0.25, 3),
      fromPosition,
      fromTarget,
      offset,
      island,
      target: fixed?.target,
    }
  }, [get, pathname, key, onMap, onMountain, atScreen, done, inTheSky, riding, portrait, reducedMotion, setArrivedPath, setOpening])

  useEffect(() => {
    const current = controls.current
    if (!current) return
    const takeOver = () => {
      if (flight.current) setArrivedPath(flight.current.island?.path ?? null)
      flight.current = null
      idle.current = false
    }
    current.addEventListener('controlstart', takeOver)
    return () => current.removeEventListener('controlstart', takeOver)
  }, [setArrivedPath])

  useFrame(({ camera, size }, delta) => {
    const current = controls.current
    if (!current) return
    if (inTheSky && useSceneStore.getState().status === 'ready') {
      nameTime.current += Math.min(delta, 0.1)
      // Look up a little, and move in slowly.
      const distance = nameDistance((camera as PerspectiveCamera).fov, size.width / size.height)
      const back = distance * (1.06 - 0.06 * Math.min(1, nameTime.current / OPENING_END))
      const { x, y, z } = NAME_POSITION
      void current.setLookAt(x, y - back * 0.08, z + back, x, y, z, false)
      return
    }
    const trip = flight.current
    if (trip) {
      trip.progress = Math.min(1, trip.progress + Math.min(delta, 0.1) / trip.seconds)
      const eased = MathUtils.smoothstep(trip.progress, 0, 1)
      const toTarget = trip.target ?? targetOf(trip.island)
      const position = trip.fromPosition.clone().lerp(toTarget.clone().add(trip.offset), eased)
      position.y += Math.sin(Math.PI * eased) * trip.lift
      const turned = trip.dive ? MathUtils.smoothstep(trip.progress * DIVE_TURN, 0, 1) : eased
      const target = trip.fromTarget.clone().lerp(toTarget, turned)
      void current.setLookAt(...position.toArray(), ...target.toArray(), false)
      if (trip.progress === 1) {
        flight.current = null
        setArrivedPath(trip.island?.path ?? null)
        setOpening('done')
      }
    } else if (idle.current && !reducedMotion && onMap && !riding) {
      void current.rotate(-IDLE_SPIN * delta, 0, false)
    }
  })

  // Slide the picture so the island is centred in the part the page content leaves free.
  useFrame(({ camera, size }, delta) => {
    const { right, top, bottom } = coveredArea(size.width, size.height, {
      isHome: pathname === HOME_PATH,
      sheetOpen,
      hasDialog: !done && !looking,
      sansonActive,
      beside: atScreen,
    })
    // Nothing covers the view in the sky or in the balloon.
    const free = inTheSky || riding
    const x = free ? 0 : right / 2
    const y = free ? 0 : (bottom - top) / 2
    const current = shift.current
    const jump = reducedMotion || current.view === ''
    current.x = jump ? x : MathUtils.damp(current.x, x, 4, delta)
    current.y = jump ? y : MathUtils.damp(current.y, y, 4, delta)
    const view = [size.width, size.height, current.x.toFixed(1), current.y.toFixed(1)].join()
    if (view === current.view) return
    current.view = view
    ;(camera as PerspectiveCamera).setViewOffset(size.width, size.height, current.x, current.y, size.width, size.height)
  })

  // Keep the speech bubble over the character's head.
  useFrame(({ camera, size }) => {
    const island = islands.find(({ path }) => path === pathname)
    if ((done && !sansonActive && flagStory === null) || !island) return
    camera.updateMatrixWorld()
    head.copy(spotOf(island))
    // On a phone the bubble would hide the flags behind Cima, or the screen next to Tuerca.
    const side = isSideLayout(size.width, size.height)
    const below = (flagStory !== null || atScreen) && !side
    if (!below) head.y += BUBBLE_HEIGHT
    head.project(camera)
    if (below) {
      placeBubbleBelow(((head.x + 1) / 2) * size.width, ((1 - head.y) / 2) * size.height, size.width)
      return
    }
    const covered = coveredArea(size.width, size.height, { isHome: pathname === HOME_PATH, sheetOpen, hasDialog: !done })
    // What Sebas says about Sansón goes to his right, away from the dog's face, and Tuerca's bubble away from the screen.
    placeBubble(((head.x + 1) / 2) * size.width, ((1 - head.y) / 2) * size.height, size.width, size.height, covered, atScreen ? 0 : done ? 0.15 : 0.5)
  })

  return (
    <CameraControls ref={controls} makeDefault enabled={opening === 'done' && !looking && !riding} minDistance={4} maxDistance={34} minPolarAngle={0.35} maxPolarAngle={1.42} />
  )
}
