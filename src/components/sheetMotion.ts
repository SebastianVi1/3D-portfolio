import { isSideLayout } from '../layout'

const EASE = 'cubic-bezier(0.22, 0.8, 0.3, 1)'

/** What was on screen just before the sheet got new parts. */
export interface Takeoff {
  /** Height of the sheet, or 0 if it was not open. */
  sheetHeight: number
  /** The line that flies to the sheet, or null when the visitor asked for everything at once. */
  line: { text: string; box: DOMRect } | null
}

/** Opens or grows the sheet, and brings the new parts into it. */
export function bringParts(sheet: HTMLElement, region: HTMLElement, added: HTMLElement[], { sheetHeight, line }: Takeoff) {
  const [first] = added
  if (!first) return

  // Measure where everything ends before any animation starts.
  const regionBox = region.getBoundingClientRect()
  const firstBox = first.getBoundingClientRect()
  const offset = firstBox.top - regionBox.top + region.scrollTop
  const scroll = line ? Math.min(offset, region.scrollHeight - region.clientHeight) : 0
  const landing = { left: firstBox.left, top: regionBox.top + offset - scroll, width: firstBox.width }

  if (sheetHeight === 0) {
    const hidden = isSideLayout(window.innerWidth, window.innerHeight) ? 'translateX(110%)' : 'translateY(105%)'
    sheet.animate([{ transform: hidden }, { transform: 'none' }], { duration: 450, easing: EASE })
  } else {
    sheet.animate([{ height: `${sheetHeight}px` }, { height: `${sheet.offsetHeight}px` }], { duration: 450, easing: EASE })
  }
  region.scrollTo({ top: scroll, behavior: 'smooth' })

  added.forEach((part, index) => {
    part.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], {
      duration: 380,
      delay: line ? 420 : 150 + index * 90,
      easing: EASE,
      fill: 'backwards',
    })
  })

  if (line) flyLine(line, landing)
}

/** A copy of the line leaves the bubble as a piece of paper and lands where the new part appears. */
function flyLine({ text, box }: NonNullable<Takeoff['line']>, landing: { left: number; top: number; width: number }) {
  const paper = document.createElement('div')
  paper.setAttribute('aria-hidden', 'true')
  paper.dataset.flyingLine = ''
  paper.className =
    'pointer-events-none fixed z-30 origin-top-left rounded-2xl border-2 border-ink bg-paper p-3 leading-snug'
  paper.textContent = text
  Object.assign(paper.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px` })
  document.body.append(paper)

  const x = landing.left - box.left
  const y = landing.top - box.top
  const scale = Math.min(1, landing.width / box.width)
  const flight = paper.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${x * 0.5}px, ${y * 0.5 - 40}px) rotate(3deg) scale(0.8)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 1, offset: 0.85 },
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0 },
    ],
    { duration: 650, easing: 'ease-in-out' },
  )
  flight.onfinish = flight.oncancel = () => paper.remove()
}
