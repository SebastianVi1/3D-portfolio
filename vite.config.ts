import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // React Three Fiber imports all of `three`, which brings in the classic WebGL renderer.
    // This site only uses WebGPURenderer, which has its own WebGL 2 fallback.
    alias: [{ find: /^three$/, replacement: 'three/webgpu' }],
  },
})
