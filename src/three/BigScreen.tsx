import { useCursor } from '@react-three/drei/web/useCursor'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { EXPERIENCE_PATH, PROJECTS_PATH } from '../content/islands'
import { projectParts } from '../content/projects'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { Hint } from './Hint'
import { DRAG_LIMIT } from './useLeaveIsland'
import { createProjectScreen, SCREEN_BOX, SCREEN_TOP } from './projectScreen'
import { raycastFirst } from './raycastFirst'

const SLIDE_MS = 4000
/** Tuerca's lines are short, so the projects of a line go a little faster. */
const TALKING_SLIDE_MS = 3000
/** After a click the visitor is reading about that project, so it stays longer. */
const PICKED_MS = 15000

const everyProject = projectParts.flat()

/**
 * The big screen of Proyectos. While Tuerca talks it shows the projects of that line, and afterwards all of them.
 * A click goes on to the next one, and the sheet moves to it. From anywhere else the screen stays on the first one.
 */
export function BigScreen({ reducedMotion }: { reducedMotion: boolean }) {
  const here = useSceneStore((state) => state.status === 'ready' && state.arrivedPath === PROJECTS_PATH)
  const { told, done } = useDialog(PROJECTS_PATH)
  // It stands between the camera and the mountain of the island behind.
  const { pathname } = useLocation()
  const folded = pathname === EXPERIENCE_PATH
  const picked = useSceneStore((state) => state.pickedProject)
  const pickProject = useSceneStore((state) => state.pickProject)
  const [hovered, setHovered] = useState(false)
  const { root, show, load, update } = useMemo(() => createProjectScreen(), [])
  const [slide, setSlide] = useState({ group: everyProject, project: 0 })
  const clickable = here && done
  const pointed = hovered && clickable
  useCursor(pointed)

  const group = done || pathname !== PROJECTS_PATH ? everyProject : projectParts[told]
  // Each line starts with its first project, and so does the end.
  const current = here && slide.group === group ? slide.project : group[0]
  const next = group[(group.indexOf(current) + 1) % group.length]

  useEffect(() => {
    void show(current, reducedMotion)
    // So it is ready in time.
    if (here) load(next).catch(() => {})
  }, [current, next, here, reducedMotion, show, load])

  useEffect(() => {
    if (!here || reducedMotion || next === current) return
    const wait = !done ? TALKING_SLIDE_MS : picked === current ? PICKED_MS : SLIDE_MS
    const timer = setTimeout(() => setSlide({ group, project: next }), wait)
    return () => clearTimeout(timer)
  }, [here, reducedMotion, done, picked, group, current, next])

  useEffect(() => {
    if (!clickable) return
    return () => pickProject(null)
  }, [clickable, pickProject])

  useFrame((_, delta) => update(Math.min(delta, 0.1), folded, reducedMotion))

  return (
    <>
      <primitive object={root} />
      {clickable && (
        <mesh
          visible={false}
          position={SCREEN_BOX.position}
          rotation-y={SCREEN_BOX.turn}
          raycast={raycastFirst}
          onPointerOver={(event) => {
            event.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
          onClick={(event) => {
            event.stopPropagation()
            if (event.delta > DRAG_LIMIT) return
            setSlide({ group, project: next })
            pickProject(next)
          }}
        >
          <boxGeometry args={SCREEN_BOX.size} />
        </mesh>
      )}
      {pointed && <Hint position={SCREEN_TOP}>Siguiente proyecto</Hint>}
    </>
  )
}
