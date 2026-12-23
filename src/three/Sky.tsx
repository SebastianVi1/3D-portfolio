import { useMemo } from 'react'
import { color, mix, normalize, positionLocal, smoothstep } from 'three/tsl'
import { BackSide, MeshBasicNodeMaterial } from 'three/webgpu'

export const HORIZON = '#bfe9f2'
const ZENITH = '#4fb0ea'

export function Sky() {
  const material = useMemo(() => {
    const height = normalize(positionLocal).y
    const sky = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false })
    sky.colorNode = mix(color(HORIZON), color(ZENITH), smoothstep(0, 0.6, height))
    return sky
  }, [])

  return (
    <mesh material={material} renderOrder={-1}>
      <sphereGeometry args={[180, 32, 16]} />
    </mesh>
  )
}
