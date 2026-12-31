import { color, max, mix, positionWorld, smoothstep, vec2 } from 'three/tsl'
import { Mesh, type Group, type Node, type Object3D, type Vector3 } from 'three/webgpu'

/** The pieces of Sansón that move. Each one is modelled by scripts/sanson.py with its origin where it turns. */
export interface SansonPieces {
  /** The head and the neck, with everything on them. */
  head: Object3D
  /** Where the head rests. */
  neck: Vector3
  /** From the visitor's side. */
  leftEar: Object3D
  rightEar: Object3D
  /** The closed eyes, and the closed mouth of its sleep. */
  lids: Object3D[]
  closedMouth: Object3D
  /** The open eyes, squeezed to blink. */
  eyes: Object3D[]
  /** The open mouth and the tongue. */
  mouth: Object3D
  tongue: Object3D
  /** The tail on the ground, and the same one with the light it gets in the air. Only one shows. */
  tail: Object3D
  raisedTail: Object3D
}

/**
 * The texture of the island still has the shadow of the giant cat, almost black, which Sansón does not cover.
 * This paints grass over it, with a softer shade under the dog.
 */
export function withoutCatShadow(day: Node<'vec3'>): Node<'vec3'> {
  const inside = (x: number, z: number, width: number, depth: number, soft: number) =>
    smoothstep(1 - soft, 1, positionWorld.xz.sub(vec2(x, z)).div(vec2(width, depth)).length()).oneMinus()
  const grass = mix(color('#66bd31'), color('#4a8f22'), inside(-6.6, -3, 1.5, 0.85, 0.5))
  // Only on the ground, not on the things that stand around it.
  const ground = smoothstep(0.32, 0.4, positionWorld.y).oneMinus()
  return mix(day, max(day, grass), inside(-6.6, -3.1, 1.65, 1.2, 0.3).mul(ground))
}

/** `model` is a copy of sanson.glb. Throws if a piece is missing. */
export function createSansonPieces(model: Group): SansonPieces {
  const find = (name: string) => {
    const object = model.getObjectByName(`sanson_${name}`)
    if (!object) throw new Error(`Missing piece of Sansón: ${name}`)
    return object
  }
  // The head moves further than the box three.js measured around it.
  model.traverse((object) => {
    if (object instanceof Mesh) object.frustumCulled = false
  })
  const head = find('cabeza')
  return {
    head,
    neck: head.position.clone(),
    leftEar: find('oreja_izq'),
    rightEar: find('oreja_der'),
    lids: [find('parpado_izq'), find('parpado_der')],
    closedMouth: find('boca'),
    eyes: [find('ojo_izq'), find('ojo_der')],
    mouth: find('jadeo'),
    tongue: find('lengua'),
    tail: find('cola'),
    raisedTail: find('cola_arriba'),
  }
}
