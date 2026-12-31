import {
  Box3, CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3,
  type Group, type Object3D, type Texture,
} from 'three/webgpu'
import { detachPiece } from './detachPiece'
import { createFlagPieces, withoutFlagShadows } from './flagPieces'
import { createGull } from './gulls'
import { createNightMaterial } from './night'
import { createSansonPieces, withoutCatShadow } from './sansonPieces'
import { createWater } from './water'
import { createWhale } from './whale'

type Tick = (t: number) => void

function shadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(8,50,96,.42)')
  gradient.addColorStop(1, 'rgba(8,50,96,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}

/** A soft round shadow, for objects that are not in the baked lighting. */
export const createShadowMaterial = () =>
  createNightMaterial(new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }))

/**
 * Copies the loaded model and adds the motion from web/visor_fuente.js.
 * Works on a copy so the model in the loader cache keeps its original pose.
 */
export function createWorld(model: Group, sansonModel: Group | null) {
  const root = model.clone(true)
  // Sansón sleeps where the island model has a giant cat. It has to be in the world before the motion and the night.
  root.getObjectByName('gato_dormido')?.removeFromParent()
  const dog = sansonModel?.clone(true)
  if (dog) root.add(...dog.children)
  root.updateMatrixWorld(true)
  const ticks: Tick[] = []

  const find = (name: string) => {
    const object = root.getObjectByName(name)
    if (!object) throw new Error(`Missing object in the model: ${name}`)
    return object
  }

  /** Runs `setup` for each top-level object whose name starts with `prefix`. */
  const each = (prefix: string, setup: (object: Object3D, index: number) => Tick) => {
    // Copy the list first: shadows are added to the root while this runs.
    const matches = root.children.filter((child) => child.name.startsWith(prefix))
    matches.forEach((object, index) => ticks.push(setup(object, index)))
  }

  root.traverse((object) => {
    if (object instanceof Mesh && object.material.map) object.material.map.anisotropy = 8
  })

  const sea = find('mar') as Mesh
  const water = createWater((sea.material as MeshBasicMaterial).map as Texture)
  sea.material = water.material
  ticks.push(water.setTime)

  const shadowMaterial = createShadowMaterial()
  const shadowGeometry = new PlaneGeometry(1, 1)
  const addShadow = (width: number, depth: number, object: Object3D): (() => void) => {
    const shadow = new Mesh(shadowGeometry, shadowMaterial)
    shadow.rotation.x = -Math.PI / 2
    shadow.scale.set(width * 1.25, depth * 1.5, 1)
    root.add(shadow)
    return () => {
      const { x, y, z } = object.position
      shadow.position.set(x + y * 0.5, 0.03, z - y * 0.5)
    }
  }

  each('velero', (o, i) => {
    const p = o.position.clone()
    const r = o.rotation.clone()
    return (t) => {
      o.position.y = p.y + Math.sin(t * 1.3 + i * 2) * 0.025
      o.rotation.z = r.z + Math.sin(t + i) * 0.05
      o.rotation.x = r.x + Math.sin(t * 0.8 + i) * 0.04
    }
  })
  each('nube', (o, i) => {
    const p = o.position.clone()
    const size = new Box3().setFromObject(o).getSize(new Vector3())
    const moveShadow = addShadow(size.x, size.z, o)
    return (t) => {
      o.position.x = p.x + Math.sin(t * 0.06 + i * 1.7) * 1.3
      o.position.y = p.y + 2.1 + Math.sin(t * 0.3 + i) * 0.08
      moveShadow()
    }
  })
  each('humo', (o) => {
    const s = o.scale.clone()
    return (t) => {
      const k = 1 + Math.sin(t * 1.1) * 0.03
      o.scale.set(s.x * k, s.y * (1 + Math.sin(t * 0.9) * 0.035), s.z * k)
      o.rotation.y = Math.sin(t * 0.3) * 0.08
    }
  })
  const balloonObject = find('globo_aerostatico')
  const drift = new Vector3()
  each('globo', (o) => {
    const p = o.position.clone()
    const moveShadow = addShadow(1.5, 1.5, o)
    return (t) => {
      o.position.set(p.x + Math.sin(t * 0.23) * 0.35, p.y + Math.sin(t * 0.6) * 0.18, p.z).add(drift)
      o.rotation.y = t * 0.08
      moveShadow()
    }
  })
  each('gaviota', (o, i) => {
    const fly = createGull(o as Mesh, i)
    const moveShadow = addShadow(0.6, 0.45, o)
    return (t) => {
      fly(t)
      moveShadow()
    }
  })
  each('avion', (o) => {
    const y = o.position.y
    return (t) => {
      o.position.y = y + Math.sin(t * 1.2) * 0.07
      o.rotation.z = Math.sin(t * 0.9) * 0.06
    }
  })
  each('contenedor', (o) => (t) => {
    o.rotation.y = Math.sin(t * 0.7) * 0.12
  })
  each('sanson', (o) => (t) => {
    const k = Math.sin(t * 1.4)
    o.scale.set(1 + k * 0.004, 1 + k * 0.016, 1 + k * 0.006)
  })
  each('espuma', (o, i) => {
    const p = o.position.clone()
    const center = new Box3().setFromObject(o).getCenter(new Vector3())
    return (t) => {
      const k = 1 + Math.sin(t * 0.8 + i) * 0.008
      o.scale.set(k, 1, k)
      o.position.x = p.x + center.x * (1 - k)
      o.position.z = p.z + center.z * (1 - k)
    }
  })

  // The big screen of `BigScreen` stands on the base of this robot.
  find('robot_cuerpo').removeFromParent()

  // The bottle opens, so its cork and its letter need to move. `find` returns the baked island that holds them.
  const contactIsland = find('isla_contacto') as Mesh
  const cork = detachPiece(contactIsland, new Box3(new Vector3(-5.88, 0.53, 3.57), new Vector3(-5.51, 0.86, 3.95)))
  const letter = detachPiece(contactIsland, new Box3(new Vector3(-7.56, 0.48, 3.71), new Vector3(-6.33, 0.9, 4.37)))
  // `Bottle` gives the letter a material of its own.
  letter.userData.baked = letter.material
  root.add(cork, letter)

  const sanson = dog && createSansonPieces(root)

  const mountain = find('isla_experiencia') as Mesh
  const mountainMaterial = mountain.material
  const flags = createFlagPieces(mountain)
  root.add(...flags.map(({ flag }) => flag))

  const whale = createWhale(find('cola_ballena') as Mesh, find('ondas_ballena') as Mesh, water.tailAway)

  /** The balloon, which the ride moves away from its place. `drift` is how far it is. */
  const balloon = {
    position: balloonObject.position,
    drift: drift as Readonly<Vector3>,
    show: (visible: boolean) => { balloonObject.visible = visible },
    move: (away: Vector3) => { drift.copy(away) },
    /** Brings it a part of the way home. */
    comeHome: (step: number) => { drift.multiplyScalar(drift.lengthSq() < 1e-4 ? 0 : Math.exp(-0.7 * step)) },
  }

  const dogIsland = (find('isla_sobre_mi') as Mesh).material
  // Where the textures still show something that is no longer there.
  const repaints = new Map([[mountainMaterial, withoutFlagShadows], [dogIsland, withoutCatShadow]])

  // The sea and the gulls already have their own.
  const materials = new Map<MeshBasicMaterial, ReturnType<typeof createNightMaterial>>()
  root.traverse((object) => {
    if (!(object instanceof Mesh) || !(object.material instanceof MeshBasicMaterial)) return
    const source = object.material
    const material = materials.get(source) ?? createNightMaterial(source, repaints.get(source))
    materials.set(source, material)
    object.material = material
  })

  const update: Tick = (t) => ticks.forEach((tick) => tick(t))
  update(0)

  return { root, find, update, cork, letter, sanson, flags, whale, balloon }
}

export type BalloonInWorld = ReturnType<typeof createWorld>['balloon']
