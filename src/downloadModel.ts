import { useSceneStore } from './store/scene'

async function download(url: string) {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`Could not download ${url}: ${response.status}`)

  // Compressed responses report the compressed size, which cannot be compared with the bytes read.
  const total = response.headers.has('content-encoding') ? 0 : Number(response.headers.get('content-length'))
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let loaded = 0
  const reader = response.body.getReader()
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    chunks.push(part.value)
    loaded += part.value.length
    if (total) useSceneStore.getState().setProgress(Math.min(1, loaded / total))
  }
  return new Blob(chunks).arrayBuffer()
}

/**
 * The island model. The download starts with the first script, next to the 3D code
 * instead of after it. A preload tag would do the same, but Safari downloads the file twice.
 */
export const modelFile = download('/models/archipielago.glb')

// World.tsx handles the error. This stops the browser reporting it before that code has loaded.
modelFile.catch(() => {})

/** Sansón, who takes the place of an animal of the island model. Without the file, the world shows without the dog. */
export const sansonFile = fetch('/models/sanson.glb')
  .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(`${response.status}`))))
  .catch((error: unknown) => {
    console.warn('Could not load Sansón', error)
    return null
  })
