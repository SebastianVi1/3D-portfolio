import type { CameraControlsImpl } from '@react-three/drei/core/CameraControls'
import { Html } from '@react-three/drei/web/Html'
import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { MathUtils, Vector3, type Object3D } from 'three/webgpu'
import { HOME_PATH } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { DRAG_LIMIT, useLeaveIsland, type Place } from './useLeaveIsland'

const TARGET_HEIGHT = 1.6
/** On an island page, labels stay hidden until the camera is at least this far out. */
const OVERVIEW_DISTANCE = 15
/** From the balloon, labels farther down than this are behind the edge of the basket. In radians. */
const BASKET_EDGE = 0.55

interface Props {
  world: Object3D
  place: Place
}

/** The clickable area and the name label of one island. */
export function IslandTarget({ world, place }: Props) {
  const { island, anchor, bounds } = place
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const introduced = useDialog(HOME_PATH).done
  const onMap = pathname === HOME_PATH && introduced
  const arriving = useSceneStore((state) => state.opening !== 'done')
  const setTold = useSceneStore((state) => state.setTold)
  const hovered = useSceneStore((state) => state.hoveredPath === island.path)
  const setHoveredPath = useSceneStore((state) => state.setHoveredPath)
  const label = useRef<HTMLDivElement>(null)
  const leaveIsland = useLeaveIsland(world, place)
  useCursor(hovered)

  const { center, size, labelPosition } = useMemo(
    () => ({
      center: bounds.getCenter(new Vector3()).setY(TARGET_HEIGHT / 2),
      size: bounds.getSize(new Vector3()),
      labelPosition: new Vector3(anchor.x, 0.15, anchor.z),
    }),
    [anchor, bounds],
  )

  // Keep the label just below the island at every zoom level.
  useFrame(({ camera, controls }) => {
    if (!label.current) return
    const distance = camera.position.distanceTo(labelPosition)
    const riding = useSceneStore.getState().balloon === 'riding'
    const scale = MathUtils.clamp(20 / distance, 0.55, 1)
    label.current.style.transform = `translateY(${(riding ? 500 : 1500) / distance}px) scale(${scale})`
    const zoom = (controls as CameraControlsImpl | null)?.distance ?? Infinity
    // The label of the island on screen would cover its character.
    const pointedAt = hovered && pathname !== island.path
    const down = Math.asin((camera.position.y - labelPosition.y) / distance)
    const behindBasket = riding && down > BASKET_EDGE
    const visible = !arriving && !behindBasket && (onMap || pointedAt || zoom > OVERVIEW_DISTANCE)
    label.current.style.visibility = visible ? 'visible' : 'hidden'
  })

  const visit = () => {
    // The home page is the map, so picking its island on the map plays the introduction again.
    if (island.path === HOME_PATH && introduced) setTold(HOME_PATH, 0)
    void navigate(island.path)
  }
  const enter = () => setHoveredPath(island.path)
  const leave = () => {
    if (useSceneStore.getState().hoveredPath === island.path) setHoveredPath(null)
  }

  return (
    <>
      {/* A simple invisible shape: testing the pointer against the full model would be slow. */}
      <mesh
        visible={false}
        position={center}
        scale={[size.x / 2, TARGET_HEIGHT, size.z / 2]}
        onPointerOver={(event) => {
          event.stopPropagation()
          enter()
        }}
        onPointerOut={leave}
        onClick={(event) => {
          event.stopPropagation()
          if (event.delta > DRAG_LIMIT) return
          // The shape is larger than the island, so around the current one it also takes clicks on the sea.
          if (pathname === island.path && leaveIsland(event)) return
          visit()
        }}
      >
        <cylinderGeometry args={[1, 1, 1, 16]} />
      </mesh>

      {/* Only the button takes the pointer, so a hidden label does not block the island behind it. */}
      <Html position={labelPosition} center zIndexRange={[10, 0]} wrapperClass="pointer-events-none">
        <div ref={label} aria-hidden>
          {/* The menu offers the same links, so keep these out of the tab order. */}
          <button
            type="button"
            tabIndex={-1}
            data-hovered={hovered}
            onPointerEnter={enter}
            onPointerLeave={leave}
            onClick={visit}
            className="pointer-events-auto cursor-pointer rounded-lg bg-paper px-3 pt-1 pb-0.5 font-display text-xl font-bold whitespace-nowrap shadow-[0_3px_0_var(--color-ink)] transition-colors data-[hovered=true]:bg-ink data-[hovered=true]:text-paper"
          >
            {island.label}
          </button>
        </div>
      </Html>
    </>
  )
}
