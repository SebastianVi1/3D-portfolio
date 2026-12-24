/** The same number between 0 and 1 for the same seed. */
function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453
  return value - Math.floor(value)
}

/** Places along the left and right edges where the fire went deeper: height from 0 to 1, depth and half length in pixels. */
const bites = {
  left: [[0.16, 13, 20], [0.62, 20, 30], [0.9, 10, 16]],
  right: [[0.3, 18, 26], [0.52, 9, 14], [0.8, 15, 24]],
}
const STEP = 7

/** The outline of a sheet with burnt sides. The top and the bottom are straight, because they go into the rolls. */
export function burntOutline(width: number, height: number) {
  const steps = Math.max(2, Math.round(height / STEP))
  const edge = (side: keyof typeof bites, seed: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const y = (i / steps) * height
      const wave = 3 + Math.sin(i * 0.45 + seed) * 2
      const depth = bites[side].reduce((sum, [at, deep, reach]) => sum + deep * Math.exp(-(((y - at * height) / reach) ** 2)), 0)
      const inset = wave + depth + noise(i + seed) * 4
      return [side === 'left' ? inset : width - inset, y]
    })
  const points = [...edge('left', 3), ...edge('right', 40).reverse()]
  return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`
}
