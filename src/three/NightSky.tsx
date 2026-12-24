import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { float, length, smoothstep, uv, vec2, vec3 } from 'three/tsl'
import {
  AdditiveBlending, InstancedMesh, MathUtils, MeshBasicNodeMaterial, Object3D, PlaneGeometry, type Group,
} from 'three/webgpu'
import { noise } from './cloudName'
import { night } from './night'

const DISTANCE = 170
const STARS = 420
/** The camera always looks down a little, so the moon has to stay low to be seen. */
const MOON = { x: -0.32, y: 0.13, z: -1 }
/** The moon takes this share of its square. The rest is its glow. */
const MOON_SIZE = 0.3

/** Little discs around the world. Points would be a single pixel on WebGPU. */
function createStars() {
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending })
  material.colorNode = vec3(0.85, 0.92, 1)
  material.opacityNode = smoothstep(0.1, 0.5, length(uv().sub(0.5))).oneMinus().mul(night)
  const stars = new InstancedMesh(new PlaneGeometry(1, 1), material, STARS)
  stars.frustumCulled = false
  const dummy = new Object3D()
  for (let i = 0; i < STARS; i++) {
    const around = noise(i + 0.1) * Math.PI * 2
    // More of them near the horizon, where the camera looks.
    const height = 0.01 + noise(i + 0.5) ** 2 * 0.95
    const flat = Math.sqrt(1 - height * height)
    dummy.position.set(Math.cos(around) * flat, height, Math.sin(around) * flat).multiplyScalar(DISTANCE)
    dummy.lookAt(0, 0, 0)
    dummy.scale.setScalar(0.35 + noise(i + 0.9) ** 3 * 0.9)
    dummy.updateMatrix()
    stars.setMatrixAt(i, dummy.matrix)
  }
  return stars
}

function createMoonMaterial() {
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false })
  const from = length(uv().sub(0.5)).mul(2)
  const disc = smoothstep(MOON_SIZE, MOON_SIZE + 0.015, from).oneMinus()
  const crater = (x: number, y: number, size: number) =>
    smoothstep(size * 0.8, size, length(uv().sub(0.5).sub(vec2(x, y)))).oneMinus().mul(0.13)
  const spots = crater(-0.05, 0.04, 0.035).add(crater(0.05, -0.02, 0.05)).add(crater(-0.03, -0.07, 0.025))
  material.colorNode = vec3(1, 0.95, 0.8).mul(float(1).sub(spots.mul(disc)))
  const halo = smoothstep(MOON_SIZE, 1, from).oneMinus().pow(3).mul(0.35)
  material.opacityNode = disc.max(halo).mul(night)
  return material
}

/** The stars and the moon. They fade in with the night. */
export function NightSky() {
  const group = useRef<Group>(null)
  const frames = useRef(0)
  const stars = useMemo(() => createStars(), [])
  const moon = useMemo(() => createMoonMaterial(), [])

  useFrame(() => {
    // Drawn once at the start, so the first nightfall does not stop to compile them.
    if (group.current) group.current.visible = night.value > 0 || frames.current++ < 3
  })

  return (
    <group ref={group}>
      <primitive object={stars} />
      <mesh
        material={moon}
        position={[MOON.x * DISTANCE, MOON.y * DISTANCE, MOON.z * DISTANCE]}
        rotation-y={MathUtils.degToRad(18)}
      >
        <planeGeometry args={[42, 42]} />
      </mesh>
    </group>
  )
}
