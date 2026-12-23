import { create } from 'zustand'

type Backend = 'webgpu' | 'webgl'

interface SceneState {
  /** Graphics API in use, or null until the renderer has started. */
  backend: Backend | null
  /** Path of the island under the pointer. The active page lives in the URL, not here. */
  hoveredPath: string | null
  setBackend: (backend: Backend) => void
  setHoveredPath: (path: string | null) => void
}

export const useSceneStore = create<SceneState>()((set) => ({
  backend: null,
  hoveredPath: null,
  setBackend: (backend) => set({ backend }),
  setHoveredPath: (hoveredPath) => set({ hoveredPath }),
}))
