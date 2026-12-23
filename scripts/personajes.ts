/**
 * Makes the web copies of the characters: src/assets/personajes-3d/glb -> public/models/personajes.
 * Run it with `bun run personajes` after exporting a character from Blender.
 */
import { Document, NodeIO, type Material, type Mesh, type Primitive } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, joinPrimitives, meshopt, palette, prune, resample, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'

const root = new URL('..', import.meta.url).pathname
const source = `${root}src/assets/personajes-3d/glb`
const target = `${root}public/models/personajes`

/**
 * The legs are loose pieces inside the body mesh. A piece belongs to a leg when it is
 * on one side of the body and ends below `top`. The leg swings from `hip`.
 * Heights are relative to the body. Tuerca has tracks instead of legs.
 */
const characters: Record<string, { top: number; hip: number } | null> = {
  sebas: { top: 0.18, hip: 0.12 },
  farero: { top: 0.12, hip: 0.1 },
  cima: { top: 0.01, hip: 0.15 },
  brasa: { top: 0.1, hip: 0.08 },
  pico: { top: 0.06, hip: 0.05 },
  tuerca: null,
}

/** Gives every vertex the number of the loose piece it belongs to. */
function findPieces(primitive: Primitive) {
  const position = primitive.getAttribute('POSITION')!
  const indices = primitive.getIndices()!
  const parent = Array.from({ length: position.getCount() }, (_, i) => i)
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  const seen = new Map<string, number>()
  for (let i = 0; i < parent.length; i++) {
    const key = position.getElement(i, []).map((value) => value.toFixed(4)).join()
    const first = seen.get(key)
    if (first === undefined) seen.set(key, i)
    else parent[find(i)] = find(first)
  }
  for (let i = 0; i < indices.getCount(); i += 3) {
    const a = find(indices.getScalar(i))
    parent[find(indices.getScalar(i + 1))] = a
    parent[find(indices.getScalar(i + 2))] = a
  }
  return parent.map((_, i) => find(i))
}

function splitLegs(doc: Document, { top, hip }: { top: number; hip: number }) {
  const body = doc.getRoot().listNodes().find((node) => node.getName().endsWith('_cuerpo'))!
  const legs = [-1, 1].map((side) => {
    const name = body.getName().replace('cuerpo', side < 0 ? 'pierna_izq' : 'pierna_der')
    const mesh = doc.createMesh(name)
    // The mesh needs its own node: compression moves mesh nodes, and the joint has to stay at the hip.
    const joint = doc.createNode(name).setTranslation([0, hip, 0])
    body.addChild(joint.addChild(doc.createNode(`${name}_malla`).setMesh(mesh)))
    return { side, mesh }
  })

  for (const primitive of body.getMesh()!.listPrimitives()) {
    const position = primitive.getAttribute('POSITION')!
    const indices = primitive.getIndices()!
    const pieces = findPieces(primitive)
    const bounds = new Map<number, { top: number; left: number; right: number }>()
    pieces.forEach((piece, i) => {
      const [x, y] = position.getElement(i, [])
      const box = bounds.get(piece) ?? { top: -Infinity, left: Infinity, right: -Infinity }
      bounds.set(piece, { top: Math.max(box.top, y), left: Math.min(box.left, x), right: Math.max(box.right, x) })
    })
    const sideOf = (vertex: number) => {
      const box = bounds.get(pieces[vertex])!
      if (box.top > top) return 0
      return box.right <= 0 ? -1 : box.left >= 0 ? 1 : 0
    }
    const triangles = new Map<number, number[]>([[-1, []], [0, []], [1, []]])
    for (let i = 0; i < indices.getCount(); i += 3) {
      const corners = [0, 1, 2].map((k) => indices.getScalar(i + k))
      triangles.get(sideOf(corners[0]))!.push(...corners)
    }
    for (const { side, mesh } of legs) {
      const list = triangles.get(side)!
      if (!list.length) continue
      const moved = position.clone()
      for (let i = 0; i < moved.getCount(); i++) {
        const [x, y, z] = position.getElement(i, [])
        moved.setElement(i, [x, y - hip, z])
      }
      const part = primitive.clone().setAttribute('POSITION', moved)
      mesh.addPrimitive(part.setIndices(indices.clone().setArray(new Uint32Array(list))))
    }
    const rest = triangles.get(0)!
    if (rest.length) primitive.setIndices(indices.clone().setArray(new Uint32Array(rest)))
    else body.getMesh()!.removePrimitive(primitive)
  }
}

/** Joins the primitives that share a material, so each moving part is drawn in one or two calls. */
function joinByMaterial(mesh: Mesh) {
  const groups = Map.groupBy(mesh.listPrimitives(), (primitive): Material | null => primitive.getMaterial())
  for (const group of groups.values()) {
    if (group.length < 2) continue
    const joined = joinPrimitives(group)
    group.forEach((primitive) => mesh.removePrimitive(primitive))
    mesh.addPrimitive(joined)
  }
}

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

for (const [name, legs] of Object.entries(characters)) {
  const doc = await io.read(`${source}/${name}.glb`)
  if (legs) splitLegs(doc, legs)
  await doc.transform(dedup(), palette({ min: 2 }))
  doc.getRoot().listMeshes().forEach(joinByMaterial)
  await doc.transform(weld(), resample(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }))
  await io.write(`${target}/${name}.glb`, doc)
  console.log(`${name}: ${Math.round(Bun.file(`${target}/${name}.glb`).size / 1000)} kB`)
}
