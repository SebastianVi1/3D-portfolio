import { isSideLayout } from './layout'

const MARGIN = 12
/** Room between the bubble and the head, taken by the tail. */
const TAIL = 16
/** Keeps the tail away from the rounded corners. */
const CORNER = 36

let bubble: HTMLElement | null = null

/** The page draws the bubble and the 3D scene moves it. This module connects them without loading Three.js early. */
export function registerBubble(element: HTMLElement | null) {
  bubble = element
}

/** Puts the bubble above a point of the screen, inside the part that the sheet leaves free. */
export function placeBubble(x: number, y: number, width: number, height: number, covered: { right: number; bottom: number }) {
  if (!bubble) return
  const { offsetWidth, offsetHeight } = bubble
  const side = isSideLayout(width, height)
  const menu = side ? 64 : 100
  const floor = height - (side ? 0 : covered.bottom)
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))
  const left = clamp(x - offsetWidth / 2, MARGIN, width - covered.right - offsetWidth - MARGIN)
  const top = clamp(y - TAIL - offsetHeight, menu, floor - offsetHeight - TAIL - MARGIN)
  bubble.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
  bubble.style.setProperty('--tail', `${clamp(x - left, CORNER, offsetWidth - CORNER).toFixed(1)}px`)
  bubble.style.opacity = '1'
}
