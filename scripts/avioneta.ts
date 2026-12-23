/** Compresses the plane of the opening scene. Usage: bun scripts/avioneta.ts <output folder of avioneta.py> */
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'

const target = `${new URL('..', import.meta.url).pathname}public/models/avioneta.glb`

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(`${process.argv[2]}/avioneta.glb`)
await doc.transform(dedup(), weld(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }))
await io.write(target, doc)
console.log(`${Math.round(Bun.file(target).size / 1000)} kB`)
