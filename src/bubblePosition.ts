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

/**
 * Puts the bubble above a point of the screen, inside the part that the sheet leaves free.
 * `tail` is where its tail goes, from 0 at its left side to 1.
 */
export function placeBubble(
  x: number, y: number, width: number, height: number, covered: { right: number; bottom: number }, tail = 0.5,
) {
  if (!bubble) return
  const { offsetWidth, offsetHeight } = bubble
  const menu = isSideLayout(width, height) ? 64 : 100
  const floor = height - covered.bottom
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))
  const left = clamp(x - offsetWidth * tail, MARGIN, width - covered.right - offsetWidth - MARGIN)
  const top = clamp(y - TAIL - offsetHeight, menu, floor - offsetHeight - TAIL - MARGIN)
  bubble.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
  bubble.style.setProperty('--tail', `${clamp(x - left, CORNER, offsetWidth - CORNER).toFixed(1)}px`)
  bubble.style.opacity = '1'
  delete bubble.dataset.below
}

/** Puts the bubble under a point of the screen, over the sheet, with its tail on top. For phones, where it would hide the view. */
export function placeBubbleBelow(x: number, y: number, width: number) {
  if (!bubble) return
  const { offsetWidth } = bubble
  const left = (width - offsetWidth) / 2
  bubble.style.transform = `translate(${left.toFixed(1)}px, ${(y + TAIL).toFixed(1)}px)`
  bubble.style.setProperty('--tail', `${Math.max(CORNER, Math.min(x - left, offsetWidth - CORNER)).toFixed(1)}px`)
  bubble.style.opacity = '1'
  bubble.dataset.below = ''
}
