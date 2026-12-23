import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Vector3, type Group, type Object3D, type PerspectiveCamera } from 'three/webgpu'
import { useSceneStore } from '../store/scene'
import { createCloudName } from './cloudName'
import { halfWidth, NAME_POSITION, OPENING_END, planeAt, PLANE_START } from './openingScript'

const LINES = ['Sebastian', 'Villarreal']
const PLANE_SCALE = 0.5
/** The plane starts and ends this far outside the picture. */
const MARGIN = 1.1

const here = new Vector3()
const ahead = new Vector3()

/** Clouds form the name, and a small plane flies through it. Then the camera goes down to the islands. */
export function Opening() {
  const [name, setName] = useState<Awaited<ReturnType<typeof createCloudName>> | null>(null)
  const [model, setModel] = useState<Group | null>(null)
  const plane = useRef<Group>(null)
  const propeller = useRef<Object3D | undefined>(undefined)
  const time = useRef(0)

  useEffect(() => {
    let current = true
    let dispose = () => {}
    createCloudName(LINES).then(
      (created) => {
        dispose = created.dispose
        if (current) setName(created)
        else dispose()
      },
      (error: unknown) => {
        console.warn('Could not make the clouds of the opening scene', error)
        useSceneStore.getState().setOpening('dive')
      },
    )
    // Without the plane, the clouds break up as if in a gust of wind.
    new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('/models/avioneta.glb')
      .then(({ scene }) => {
        if (!current) return
        propeller.current = scene.getObjectByName('helice')
        setModel(scene)
      })
      .catch((error: unknown) => console.warn('Could not load the plane', error))
    return () => {
      current = false
      dispose()
    }
  }, [])

  useFrame(({ camera, size }, delta) => {
    const { status, opening, setOpening } = useSceneStore.getState()
    if (!name || status !== 'ready') return
    const step = Math.min(delta, 0.1)
    time.current += step
    const t = time.current
    const reach = halfWidth((camera as PerspectiveCamera).fov, size.width / size.height) + MARGIN
    name.update(t, reach)

    if (plane.current) {
      plane.current.visible = t > PLANE_START && t < OPENING_END + 0.3
      planeAt(t, reach, here)
      planeAt(t + 0.05, reach, ahead).sub(here)
      plane.current.position.copy(here)
      // Turned a little to the camera, with the nose and the wings following the curve.
      plane.current.rotation.set(0.28 + ahead.y * 2, -Math.atan2(ahead.z, ahead.x) - 0.22, Math.atan2(ahead.y, ahead.x), 'YXZ')
    }
    if (propeller.current) propeller.current.rotation.x += step * 38
    if (t >= OPENING_END && opening === 'name') setOpening('dive')
  })

  return (
    <group position={NAME_POSITION}>
      {name && <primitive object={name.mesh} />}
      {model && (
        <group ref={plane} visible={false} scale={PLANE_SCALE}>
          <primitive object={model} />
        </group>
      )}
    </group>
  )
}
