import { create } from 'zustand'
import { HOME_PATH } from '../content/islands'

type Backend = 'webgpu' | 'webgl'
/**
 * The opening scene of the home page. `name`: clouds form the name, over an empty sky, and a plane breaks them.
 * `dive`: the camera goes down to the lighthouse keeper.
 */
type Opening = 'name' | 'dive' | 'done'
type Status = 'loading' | 'ready' | 'failed'

// It only plays when the site opens on the home page, and never for visitors who prefer less motion.
const playsOpening =
  window.location.pathname === HOME_PATH && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface SceneState {
  opening: Opening
  /** `failed` means this device cannot show the 3D world, so the site shows a picture instead. */
  status: Status
  /** Share of the model downloaded, from 0 to 1, or null while the size is unknown. */
  progress: number | null
  /** Graphics API in use, or null until the renderer has started. */
  backend: Backend | null
  /** Path of the island under the pointer. The active page lives in the URL, not here. */
  hoveredPath: string | null
  /** Path of the island the camera has reached, or null during a flight. */
  arrivedPath: string | null
  /** Number of parts each character has told, by path. It lasts until the site is reloaded. */
  told: Record<string, number>
  setStatus: (status: Status) => void
  setOpening: (opening: Opening) => void
  setProgress: (progress: number | null) => void
  setBackend: (backend: Backend) => void
  setHoveredPath: (path: string | null) => void
  setArrivedPath: (path: string | null) => void
  setTold: (path: string, parts: number) => void
}

export const useSceneStore = create<SceneState>()((set) => ({
  status: 'loading',
  opening: playsOpening ? 'name' : 'done',
  progress: null,
  backend: null,
  hoveredPath: null,
  arrivedPath: null,
  told: {},
  setStatus: (status) => set(status === 'failed' ? { status, opening: 'done' } : { status }),
  setOpening: (opening) => set({ opening }),
  setProgress: (progress) => set({ progress }),
  setBackend: (backend) => set({ backend }),
  setHoveredPath: (hoveredPath) => set({ hoveredPath }),
  setArrivedPath: (arrivedPath) => set({ arrivedPath }),
  setTold: (path, parts) => set(({ told }) => ({ told: { ...told, [path]: parts } })),
}))
