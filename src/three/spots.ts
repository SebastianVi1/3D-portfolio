import { Vector3 } from 'three/webgpu'
import type { Island } from '../content/islands'

const spots = new Map<string, Vector3>()

/** Where the island's character stands now. `Character` updates it every frame, and the camera flies to it. */
export function spotOf({ path, character }: Island) {
  let spot = spots.get(path)
  if (!spot) {
    const [x, z] = character.path[0]
    spot = new Vector3(x, character.ground, z)
    spots.set(path, spot)
  }
  return spot
}
