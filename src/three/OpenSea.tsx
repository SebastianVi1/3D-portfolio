import { useLocation } from 'react-router'
import { BackSide, type Object3D } from 'three/webgpu'
import { useLeaveIsland, type Place } from './useLeaveIsland'

/** Takes the clicks that nothing else in the world takes. On an island page, a click on the sea or the sky shows the map. */
export function OpenSea({ world, places }: { world: Object3D; places: Place[] }) {
  const { pathname } = useLocation()
  const leave = useLeaveIsland(world, places.find(({ island }) => island.path === pathname))
  return (
    // Around everything, so it is always the last thing under the pointer.
    <mesh visible={false} onClick={leave}>
      <sphereGeometry args={[200, 16, 8]} />
      <meshBasicMaterial side={BackSide} />
    </mesh>
  )
}
