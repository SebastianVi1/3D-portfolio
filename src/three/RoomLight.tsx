import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { PMREMGenerator, type WebGPURenderer } from 'three/webgpu'

export const DAY_LIGHT = 0.55

/** Reflections for the glass bottle. Every other material is baked and unlit. */
export function RoomLight() {
  const get = useThree((state) => state.get)

  useEffect(() => {
    const { gl, scene } = get()
    const generator = new PMREMGenerator(gl as unknown as WebGPURenderer)
    const room = new RoomEnvironment()
    const target = generator.fromScene(room, 0.04)
    scene.environment = target.texture
    scene.environmentIntensity = DAY_LIGHT
    return () => {
      scene.environment = null
      target.dispose()
      room.dispose()
      generator.dispose()
    }
  }, [get])

  return null
}
