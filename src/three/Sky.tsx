import { useMemo } from 'react'
import { color, mix, normalize, positionLocal, smoothstep } from 'three/tsl'
import { BackSide, MeshBasicNodeMaterial } from 'three/webgpu'
import { night } from './night'

export const HORIZON = '#bfe9f2'
const ZENITH = '#4fb0ea'
export const NIGHT_HORIZON = '#1d3a6b'
const NIGHT_ZENITH = '#070f2b'

export function Sky() {
  const material = useMemo(() => {
    const height = normalize(positionLocal).y
    const sky = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false })
    const day = mix(color(HORIZON), color(ZENITH), smoothstep(0, 0.6, height))
    const dark = mix(color(NIGHT_HORIZON), color(NIGHT_ZENITH), smoothstep(0, 0.45, height))
    sky.colorNode = mix(day, dark, night)
    return sky
  }, [])

  return (
    <mesh material={material} renderOrder={-1}>
      <sphereGeometry args={[180, 32, 16]} />
    </mesh>
  )
}
