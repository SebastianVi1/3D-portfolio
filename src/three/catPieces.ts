import { Box3, CapsuleGeometry, Group, Mesh, SphereGeometry, Vector3, type Material } from 'three/webgpu'
import { detachPiece } from './detachPiece'
import { paint } from './paint'

/** The pieces of the cat that move. Each one rests at its place in the sleeping cat. */
export interface CatPieces {
  /** The whole head. It turns around the neck. */
  head: Group
  /** Where the head rests. */
  neck: Vector3
  /** From the visitor's side. They turn around their base. */
  leftEar: Group
  rightEar: Group
  leftLid: Mesh
  rightLid: Mesh
  /** The open eyes and the eyebrows, hidden while it sleeps. */
  eyes: Group[]
  brows: Mesh[]
}

/** Relative to the cat, like every number below. */
const NECK = new Vector3(-0.6, 0.42, 0.3)

/** A box for each piece, for `detachPiece`. */
const SEEDS = {
  // The tips. An ear is only a few large triangles, and its base is inside the head.
  leftEar: [[-1.16, 1.05, 0], [-1.09, 1.1, 0.08]],
  rightEar: [[-0.13, 1.03, 0.12], [-0.06, 1.1, 0.2]],
  leftLid: [[-1.16, 0.82, 0.75], [-0.99, 0.905, 0.9]],
  // Above the whisker.
  rightLid: [[-0.59, 0.85, 0.87], [-0.41, 0.905, 0.97]],
  // The ball of the head, with the nose, the whiskers and the stripes of the forehead.
  head: [[-1.35, 0.6, 0.5], [-0.05, 1.2, 1.2]],
} as const

const EAR_BASES = { leftEar: new Vector3(-0.98, 0.9, 0.24), rightEar: new Vector3(-0.32, 0.82, 0.32) }

/** The middle of the ball of the head, and of each closed eye. */
const SKULL = new Vector3(-0.705, 0.66, 0.53)
const EYES = [new Vector3(-1.074, 0.875, 0.825), new Vector3(-0.5, 0.875, 0.925)]

/** The way the face looks. */
const FACE = new Vector3(-0.17, 0.12, 0.98).normalize()

/** An angry eyelid cuts the eye along this line, lower next to the nose. In the units of the eye, from its middle. */
const LID = { height: 0.3, slope: 0.5 }

/**
 * Dark ovals with a shine, like the eyes of Sebas, but angry. `balls` can be squeezed to blink.
 * The eyebrows stay, and grow from nothing.
 */
function createEyes() {
  const dark = paint('#3a2018', '#2a1510')
  const shine = paint('#ffffff', '#ffffff', 1)
  const round = new SphereGeometry(1, 32, 20)
  const eyes = new Group()
  const balls: Group[] = []
  const brows: Mesh[] = []
  for (const [i, place] of EYES.entries()) {
    /** Direction of the nose. */
    const inner = i ? -1 : 1
    const cut = new SphereGeometry(1, 40, 32)
    const { position } = cut.attributes
    for (let k = 0; k < position.count; k++) {
      position.setY(k, Math.min(position.getY(k), LID.height - LID.slope * inner * position.getX(k)))
    }
    cut.computeVertexNormals()

    const ball = new Group()
    const layers: { geometry: SphereGeometry; material: Material; size: [number, number, number]; at: [number, number, number] }[] = [
      { geometry: cut, material: dark, size: [0.092, 0.1, 0.05], at: [0, 0, 0] },
      { geometry: round, material: shine, size: [0.02, 0.022, 0.018], at: [-0.026, -0.012, 0.048] },
      { geometry: round, material: shine, size: [0.01, 0.011, 0.01], at: [0.022, -0.052, 0.04] },
    ]
    for (const { geometry, material, size, at } of layers) {
      const oval = new Mesh(geometry, material)
      oval.scale.set(...size)
      oval.position.set(...at)
      ball.add(oval)
    }
    const brow = new Mesh(new CapsuleGeometry(0.02, 0.17, 6, 14), dark)
    brow.position.set(-0.008 * inner, 0.062, 0.035)
    brow.rotation.z = Math.PI / 2 - inner * 0.5
    balls.push(ball)
    brows.push(brow)

    const eye = new Group()
    eye.add(ball, brow)
    eye.position.copy(place).sub(NECK)
    // Between flat against the head and straight ahead, so both look the same way.
    const outwards = place.clone().sub(SKULL).normalize()
    eye.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), outwards.lerp(FACE, 0.55).normalize())
    eyes.add(eye)
  }
  return { eyes, balls, brows }
}

/** Cuts the head of the sleeping cat out of its body. The pieces stay children of the cat, so they breathe with it. */
export function createCatPieces(cat: Mesh): CatPieces {
  cat.updateWorldMatrix(true, false)
  const cut = (name: keyof typeof SEEDS) => {
    const [from, to] = SEEDS[name]
    const piece = detachPiece(cat, new Box3(cat.localToWorld(new Vector3(...from)), cat.localToWorld(new Vector3(...to))), name in EAR_BASES)
    cat.worldToLocal(piece.position)
    return piece
  }

  const head = new Group()
  head.position.copy(NECK)
  cat.add(head)
  const hold = (piece: Mesh, holder: Group = head, at = NECK) => {
    piece.position.sub(at)
    holder.add(piece)
    return piece
  }
  const ear = (name: keyof typeof EAR_BASES) => {
    const group = new Group()
    const base = EAR_BASES[name]
    group.position.copy(base).sub(NECK)
    hold(cut(name), group, base)
    head.add(group)
    return group
  }

  // The small pieces first, because the box of the head contains some of them.
  const leftEar = ear('leftEar')
  const rightEar = ear('rightEar')
  const leftLid = hold(cut('leftLid'))
  const rightLid = hold(cut('rightLid'))
  hold(cut('head'))
  // It fills the gap under the raised head. While the cat sleeps it is inside the head.
  const throat = new Mesh(new SphereGeometry(1, 40, 24), paint('#d9701c', '#b4530f'))
  throat.position.copy(SKULL).y -= 0.02
  throat.scale.set(0.45, 0.44, 0.34)
  cat.add(throat)
  const { eyes, balls, brows } = createEyes()
  head.add(eyes)
  return { head, neck: NECK, leftEar, rightEar, leftLid, rightLid, eyes: balls, brows }
}
