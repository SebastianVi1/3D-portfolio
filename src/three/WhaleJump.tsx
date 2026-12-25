import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import { useSceneStore } from '../store/scene'
import { Hint } from './Hint'
import { DRAG_LIMIT } from './useLeaveIsland'
import { raycastFirst } from './raycastFirst'
import { JUMP_END, type Whale } from './whale'

/** Seconds that the whale stays in the air for visitors who prefer less motion. */
const STILL_SECONDS = 2

/** The tail in the sea. A click makes the whale jump. */
export function WhaleJump({ whale, reducedMotion }: { whale: Whale; reducedMotion: boolean }) {
  const ready = useSceneStore((state) => state.status === 'ready' && state.opening === 'done')
  const [jumping, setJumping] = useState(false)
  const [hovered, setHovered] = useState(false)
  const time = useRef(0)
  const posed = useRef(false)
  const pointed = hovered && ready && !jumping
  useCursor(pointed)

  useFrame((_, delta) => {
    if (!jumping) {
      if (!posed.current) whale.pose(0)
      posed.current = true
      return
    }
    time.current += Math.min(delta, 0.05)
    const over = time.current >= (reducedMotion ? STILL_SECONDS : JUMP_END)
    whale.pose(over ? 0 : reducedMotion ? whale.still : time.current)
    if (over) setJumping(false)
  })

  return (
    <>
      {ready && !jumping && (
        <mesh
          visible={false}
          position={[-3.28, 0.6, -1.6]}
          raycast={raycastFirst}
          onPointerOver={(event) => {
            event.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
          onClick={(event) => {
            event.stopPropagation()
            if (event.delta > DRAG_LIMIT) return
            time.current = 0
            setHovered(false)
            setJumping(true)
          }}
        >
          <boxGeometry args={[1.5, 1.3, 0.9]} />
        </mesh>
      )}
      {pointed && <Hint position={[-3.28, 1.4, -1.6]}>¿Saltará?</Hint>}
    </>
  )
}
