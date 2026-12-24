import { Mesh, type Intersection, type Raycaster } from 'three/webgpu'

/** Reports hits as the nearest ones. For things to click on an island, whose own clickable area contains them and would hide them. */
export function raycastFirst(this: Mesh, raycaster: Raycaster, hits: Intersection[]) {
  const own: Intersection[] = []
  Mesh.prototype.raycast.call(this, raycaster, own)
  for (const hit of own) hits.push({ ...hit, distance: 0 })
}
