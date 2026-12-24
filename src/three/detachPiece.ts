import { Box3, BufferGeometry, Float32BufferAttribute, Mesh, Vector3 } from 'three/webgpu'

/**
 * Moves a loose piece out of a mesh and into a mesh of its own, so it can be animated.
 * The piece is every triangle connected to one that lies inside `seed`, a box in world units.
 * With `touching`, one corner inside the box is enough, for pieces with large triangles.
 * The new mesh has its origin at the centre of the piece.
 */
export function detachPiece(source: Mesh, seed: Box3, touching = false) {
  const { attributes } = source.geometry
  const { position, uv } = attributes
  const index = Array.from(source.geometry.index!.array)
  const point = new Vector3()

  // Vertices are repeated along the seams of the texture, so compare them by position.
  const numbers = new Map<string, number>()
  const points: Vector3[] = []
  const pointOf = Array.from({ length: position.count }, (_, i) => {
    point.fromBufferAttribute(position, i).applyMatrix4(source.matrixWorld)
    const key = point.toArray().map((value) => value.toFixed(4)).join()
    let number = numbers.get(key)
    if (number === undefined) {
      number = points.push(point.clone()) - 1
      numbers.set(key, number)
    }
    return number
  })

  const triangles = Array.from({ length: index.length / 3 }, (_, i) => index.slice(i * 3, i * 3 + 3))
  const taken = new Set<number>()
  const inSeed = (corner: number) => seed.containsPoint(points[pointOf[corner]])
  const inPiece = triangles.map((corners) => (touching ? corners.some(inSeed) : corners.every(inSeed)))
  triangles.forEach((corners, i) => {
    if (inPiece[i]) corners.forEach((corner) => taken.add(pointOf[corner]))
  })
  for (let grew = true; grew; ) {
    grew = false
    triangles.forEach((corners, i) => {
      if (inPiece[i] || !corners.some((corner) => taken.has(pointOf[corner]))) return
      inPiece[i] = grew = true
      corners.forEach((corner) => taken.add(pointOf[corner]))
    })
  }

  const corners = triangles.filter((_, i) => inPiece[i]).flat()
  if (!corners.length) throw new Error(`No loose piece there in ${source.name}`)
  const center = new Box3().setFromPoints(corners.map((i) => points[pointOf[i]])).getCenter(new Vector3())
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(
    corners.flatMap((i) => point.copy(points[pointOf[i]]).sub(center).toArray()), 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(corners.flatMap((i) => [uv.getX(i), uv.getY(i)]), 2))
  const piece = new Mesh(geometry, source.material)
  piece.position.copy(center)

  // The model in the loader cache shares the geometry, so change a copy.
  const rest = new BufferGeometry()
  for (const [name, attribute] of Object.entries(attributes)) rest.setAttribute(name, attribute)
  rest.setIndex(triangles.filter((_, i) => !inPiece[i]).flat())
  source.geometry = rest
  return piece
}
