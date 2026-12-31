import type { ThreeEvent } from '@react-three/fiber'
import { useLocation, useNavigate } from 'react-router'
import { Raycaster, Vector3, type Box3, type Object3D, type Ray } from 'three/webgpu'
import { HOME_PATH, type Island } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { spotOf } from './spots'

/** Pointer travel in pixels above which a click counts as dragging the camera. */
export const DRAG_LIMIT = 6
/** Names in archipielago.glb of what stands on the islands. The rest is sea, or moves over it. */
const ON_LAND = /^(isla|sanson|robot|lava|engrane|contenedor|botella)_/
const CHARACTER_HEIGHT = 0.7
/** A little more than the character, so a click just next to it does not leave the island. */
const CHARACTER_RADIUS = 0.3

export interface Place {
  island: Island
  anchor: Vector3
  /** The box of the foam around the island. */
  bounds: Box3
}

/** Whether the ray meets the island or its character before the sea. */
function meetsIsland(world: Object3D, ray: Ray, { island, bounds }: Place) {
  const feet = spotOf(island)
  const head = feet.clone().setY(feet.y + CHARACTER_HEIGHT)
  if (ray.distanceSqToSegment(feet, head) < CHARACTER_RADIUS ** 2) return true
  for (const { object, point } of new Raycaster(ray.origin, ray.direction).intersectObject(world)) {
    if (object.name.startsWith('mar')) return false
    if (!ON_LAND.test(object.name)) continue
    return point.x > bounds.min.x && point.x < bounds.max.x && point.z > bounds.min.z && point.z < bounds.max.z
  }
  return false
}

/** Returns a click handler that goes back to the map if the click is outside `place`, and says if it did. */
export function useLeaveIsland(world: Object3D, place: Place | undefined) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const introduced = useDialog(HOME_PATH).done
  const setTold = useSceneStore((state) => state.setTold)
  const onMap = pathname === HOME_PATH && introduced

  return ({ delta, nativeEvent, ray }: ThreeEvent<MouseEvent>) => {
    if (onMap || delta > DRAG_LIMIT || useSceneStore.getState().opening !== 'done') return false
    // The labels are over the canvas, and their clicks also get here, with a wrong position.
    if (!(nativeEvent.target instanceof HTMLCanvasElement)) return false
    // The second click of a double click on an island of the map, when the camera is already on its way.
    if (nativeEvent.detail > 1) return false
    if (place && meetsIsland(world, ray, place)) return false
    // Whoever asks for the map gets the map, even without having heard the introduction.
    setTold(HOME_PATH, Infinity)
    if (pathname !== HOME_PATH) void navigate(HOME_PATH)
    return true
  }
}
