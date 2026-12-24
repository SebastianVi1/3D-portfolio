import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { EXPERIENCE_PATH, PROJECTS_PATH } from '../content/islands'
import { useSceneStore } from '../store/scene'
import { createProjectScreen, slideCount } from './projectScreen'

const SLIDE_MS = 4000

/** The big screen of Proyectos shows the projects one after another. From anywhere else it stays on the first one. */
export function BigScreen({ reducedMotion }: { reducedMotion: boolean }) {
  const here = useSceneStore((state) => state.status === 'ready' && state.arrivedPath === PROJECTS_PATH)
  // It stands between the camera and the mountain of the island behind.
  const folded = useLocation().pathname === EXPERIENCE_PATH
  const [slide, setSlide] = useState(0)
  const { root, show, load, update } = useMemo(() => createProjectScreen(), [])

  useEffect(() => {
    if (!here || reducedMotion) return
    const timer = setInterval(() => setSlide((current) => (current + 1) % slideCount), SLIDE_MS)
    return () => {
      clearInterval(timer)
      setSlide(0)
    }
  }, [here, reducedMotion])

  useEffect(() => {
    void show(slide, reducedMotion)
    // The next one, so it is ready in time.
    if (here && !reducedMotion) load((slide + 1) % slideCount).catch(() => {})
  }, [slide, here, reducedMotion, show, load])

  useFrame((_, delta) => update(Math.min(delta, 0.1), folded, reducedMotion))

  return <primitive object={root} />
}
