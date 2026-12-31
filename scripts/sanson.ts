/** Compresses Sansón, the dog of Sobre mí. Usage: bun scripts/sanson.ts <output folder of sanson.py> */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRMaterialsUnlit } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'

const target = `${new URL('..', import.meta.url).pathname}public/models/sanson.glb`

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(`${process.argv[2]}/sanson.glb`)

// The light is already in the vertex colours, like the rest of the world.
const unlit = doc.createExtension(KHRMaterialsUnlit).createUnlit()
for (const material of doc.getRoot().listMaterials()) {
  material.setBaseColorFactor([1, 1, 1, 1]).setEmissiveFactor([0, 0, 0]).setDoubleSided(false).setExtension('KHR_materials_unlit', unlit)
}

// Each mesh gets a node of its own: compression moves mesh nodes, and the named ones have to stay where they turn.
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh()
  if (!mesh) continue
  node.setMesh(null).addChild(doc.createNode(`${node.getName()}_malla`).setMesh(mesh))
}

await doc.transform(dedup(), weld(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }))
await io.write(target, doc)
console.log(`${Math.round(Bun.file(target).size / 1000)} kB`)
