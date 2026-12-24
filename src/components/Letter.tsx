import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { letter } from '../content/letter'
import { contacts } from '../content/profile'
import { CONTACT_PATH } from '../content/islands'
import { letterEntrance, letterWidth } from '../layout'
import { useSceneStore } from '../store/scene'
import { useDialog } from '../useDialog'
import { useReducedMotion } from '../useReducedMotion'
import { burntOutline } from './parchment'
import { primaryButton } from './ui'

const INK = '#3a2113'
const ROLL_HEIGHT = 50
/** The paper goes this far under each roll. */
const TUCK = 22

/** Width, colour and opacity of the strokes that burn the edge, from the outside in. */
const SCORCH: [width: number, color: string, opacity: number][] = [
  [52, '#8f5420', 0.07], [44, '#8f5420', 0.09], [37, '#8f5420', 0.12], [30, '#7a4418', 0.15], [24, '#5f3212', 0.2],
  [19, '#452410', 0.28], [15, '#2f180c', 0.4], [11, '#2a150b', 0.6], [7, '#1c0e08', 1],
]

/** The burnt sheet behind the text, drawn for its exact size so the edges never stretch. */
function Paper({ width, height }: { width: number; height: number }) {
  const id = useId()
  const outline = burntOutline(width, height)
  return (
    <svg aria-hidden width={width} height={height} className="absolute inset-0">
      <defs>
        <linearGradient id={`${id}paper`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8e6b8" />
          <stop offset="0.55" stopColor="#f0d598" />
          <stop offset="1" stopColor="#e2bb77" />
        </linearGradient>
        <linearGradient id={`${id}curl`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a3416" stopOpacity="0.65" />
          <stop offset={70 / height} stopColor="#5a3416" stopOpacity="0" />
          <stop offset={1 - 70 / height} stopColor="#5a3416" stopOpacity="0" />
          <stop offset="1" stopColor="#5a3416" stopOpacity="0.6" />
        </linearGradient>
        <clipPath id={`${id}shape`}>
          <path d={outline} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}shape)`}>
        <rect width={width} height={height} fill={`url(#${id}paper)`} />
        {/* Stains and creases of a long trip. */}
        <g fill="none" stroke="#a8752f" strokeOpacity="0.28" strokeWidth="5">
          <circle cx={width * 0.8} cy={height * 0.2} r="38" />
          <circle cx={width * 0.83} cy={height * 0.215} r="33" strokeWidth="2" />
        </g>
        <ellipse cx={width * 0.2} cy={height * 0.8} rx="70" ry="42" fill="#a8752f" fillOpacity="0.13" />
        {[0.34, 0.67].map((at) => (
          <g key={at} fill="none" strokeWidth="2">
            <path d={`M0 ${height * at}Q${width / 2} ${height * at + 7} ${width} ${height * at - 3}`} stroke="#8c5f26" strokeOpacity="0.28" />
            <path d={`M0 ${height * at + 2.5}Q${width / 2} ${height * at + 9.5} ${width} ${height * at - 0.5}`} stroke="#fff8e0" strokeOpacity="0.6" />
          </g>
        ))}
        {/* Many faint strokes make a soft edge. A blur filter would be drawn again on every frame of the animation. */}
        {SCORCH.map(([strokeWidth, stroke, strokeOpacity]) => (
          <path key={strokeWidth} d={outline} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeOpacity={strokeOpacity} strokeLinejoin="round" />
        ))}
        <rect width={width} height={height} fill={`url(#${id}curl)`} />
      </g>
    </svg>
  )
}

/** Embers that are still alive, in a layer of their own so that only their opacity changes. */
function Embers({ width, height }: { width: number; height: number }) {
  return (
    <svg aria-hidden width={width} height={height} className="absolute inset-0 motion-safe:animate-pulse">
      <path
        d={burntOutline(width, height)}
        fill="none"
        stroke="#ff8b2e"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="9 70 4 38 14 95"
      />
    </svg>
  )
}

/** One end of the sheet, still rolled up. */
function Roll({ width, bottom, ref, children }: { width: number; bottom?: boolean; ref: Ref<HTMLDivElement>; children?: ReactNode }) {
  const id = useId()
  const right = width - 15
  return (
    <div ref={ref} className="relative z-10 shrink-0" style={bottom ? { marginTop: -TUCK } : { marginBottom: -TUCK }}>
      <svg
        aria-hidden
        width={width}
        height={ROLL_HEIGHT}
        className={`block overflow-visible ${bottom ? 'rotate-[0.7deg]' : '-rotate-[0.7deg]'}`}
      >
        <defs>
          <linearGradient id={`${id}round`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dcae66" />
            <stop offset="0.3" stopColor="#fbeabd" />
            <stop offset="0.62" stopColor="#e9c583" />
            <stop offset="1" stopColor="#a87032" />
          </linearGradient>
          <clipPath id={`${id}shape`}>
            <path d={`M15 3H${right}V47H15A12 22 0 0 1 15 3Z`} />
          </clipPath>
          <radialGradient id={`${id}soot`}>
            <stop offset="0.45" stopColor="#2a150b" />
            <stop offset="1" stopColor="#2a150b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={`M12 9H${right + 4}V54H16Z`} fill="#28140a" fillOpacity="0.28" />
        <g clipPath={`url(#${id}shape)`}>
          <rect width={width} height={ROLL_HEIGHT} fill={`url(#${id}round)`} />
          <path d={`M40 14H${width * 0.42}M${width * 0.5} 11H${width * 0.58}M${width * 0.6} 38H${width - 60}`} stroke="#8c5f26" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
          <g fill={`url(#${id}soot)`}>
            <ellipse cx="6" cy={bottom ? 40 : 14} rx="32" ry="25" fillOpacity="0.9" />
            <ellipse cx={width * 0.7} cy={bottom ? 52 : -2} rx="42" ry="15" fillOpacity="0.85" />
            <ellipse cx={right} cy={bottom ? 10 : 44} rx="27" ry="19" fillOpacity="0.75" />
          </g>
        </g>
        <path d={`M15 3H${right}V47H15A12 22 0 0 1 15 3Z`} fill="none" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        {/* The open end, with the turns of the paper. */}
        <ellipse cx={right} cy="25" rx="12" ry="22" fill="#c08a45" stroke={INK} strokeWidth="3.5" />
        <path
          d={`M${right + 1} 38c-5 0-7.5-6-7.5-13s3-12 7-12 6 5 6 11-2 8-4.5 8-3.5-3-3.5-7 1.5-4 2.500-4`}
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {children}
    </div>
  )
}

function Seal() {
  return (
    <svg aria-hidden viewBox="0 0 76 76" className="size-[76px] shrink-0 rotate-[-10deg]">
      <path
        d="M38 4c8-3 13 4 20 7s13 7 12 15 4 13 0 20-7 14-15 16-12 9-20 8-13-5-19-9S6 51 6 43 2 28 8 21 30 7 38 4Z"
        fill="#c8321f" stroke={INK} strokeWidth="3.5"
      />
      <circle cx="38" cy="37" r="21" fill="#a92516" stroke="#7d180d" strokeWidth="2.5" />
      {/* A lighthouse. */}
      <path d="M33 50l2-18h6l2 18ZM33 29h10M35 28v-5h6v5M34 23l4-5 4 5M46 25l7-3M46 28l7 2M30 25l-7-3M30 28l-7 2" fill="none" stroke="#ffb9a6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 22c3-6 9-9 14-11" fill="none" stroke="#f07a62" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

/** The letter of the bottle, over the whole page. */
export function Letter() {
  const state = useSceneStore((state) => state.letter)
  const setLetter = useSceneStore((state) => state.setLetter)

  // Leaving the page puts the letter back.
  useEffect(() => () => setLetter('closed'), [setLetter])

  // It is there from the click, still invisible, so the browser has drawn it by the time it has to move.
  return state !== 'closed' && <OpenLetter arrived={state === 'open'} onClosed={() => setLetter('closed')} />
}

function OpenLetter({ arrived, onClosed }: { arrived: boolean; onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const shade = useRef<HTMLDivElement>(null)
  const topRoll = useRef<HTMLDivElement>(null)
  const bottomRoll = useRef<HTMLDivElement>(null)
  /** Three boxes, one inside the other. See `unroll`. */
  const lowerCut = useRef<HTMLDivElement>(null)
  const upperCut = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { sheetOpen, done } = useDialog(CONTACT_PATH)
  const closing = useRef(false)
  const animations = useRef<Animation[]>([])
  const reducedMotion = useReducedMotion()
  const [width, setWidth] = useState(() => letterWidth(window.innerWidth))
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    // The browser gives the focus back to where it was when this closes.
    const element = dialog.current!
    element.showModal()
    // Start reading at the top. The browser would go to the link at the end.
    heading.current!.focus({ preventScroll: true })
    element.scrollTop = 0
    return () => element.close()
  }, [])

  useLayoutEffect(() => {
    const measure = () => {
      setWidth(letterWidth(window.innerWidth))
      setHeight(text.current!.offsetHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(text.current!)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  /**
   * The rolls part from the middle and the sheet stays still between them. Only transforms and opacity change, which the
   * browser animates without drawing the letter again. Two boxes that hide their overflow slide apart to uncover the
   * sheet: one cuts it from above and the other from below, and the sheet itself moves the other way to stay in place.
   */
  const unroll = useCallback((backwards: boolean) => {
    const half = Math.max(0, text.current!.offsetHeight / 2 - TUCK)
    // It takes over from the letter of the 3D world, where that one ends.
    const { x, y, scale } = letterEntrance(window.innerWidth, window.innerHeight, { sheetOpen, hasDialog: !done })
    const options = {
      fill: 'both',
      direction: backwards ? 'reverse' : 'normal',
      duration: backwards ? 380 : 850,
      easing: backwards ? 'cubic-bezier(.5,0,.6,1)' : 'cubic-bezier(.22,.8,.25,1)',
    } as const
    const slide = (element: HTMLElement | null, from: number) =>
      element!.animate([{ transform: `translateY(${from}px)` }, { transform: 'translateY(0)' }], options)
    return [
      shade.current!.animate([{ opacity: 0 }, { opacity: 1 }], options),
      scroll.current!.animate([{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: 'none' }], options),
      scroll.current!.animate([{ opacity: 0.002 }, { opacity: 1 }], { ...options, duration: 70, delay: backwards ? 310 : 0, easing: 'linear' }),
      slide(topRoll.current, half),
      slide(bottomRoll.current, -half),
      slide(lowerCut.current, half),
      slide(upperCut.current, -2 * half),
      slide(sheet.current, half),
    ]
  }, [sheetOpen, done])

  // Rolled up and waiting for the letter of the 3D world.
  useLayoutEffect(() => {
    if (reducedMotion) return
    const waiting = unroll(false)
    waiting.forEach((animation) => animation.pause())
    animations.current = waiting
    return () => waiting.forEach((animation) => animation.cancel())
  }, [reducedMotion, unroll])

  useLayoutEffect(() => {
    if (arrived) animations.current.forEach((animation) => animation.play())
  }, [arrived, unroll])

  const close = () => {
    if (closing.current) return
    closing.current = true
    if (reducedMotion || !arrived) return onClosed()
    const rolling = unroll(true)
    animations.current.forEach((animation) => animation.cancel())
    void Promise.all(rolling.map(({ finished }) => finished)).then(onClosed, onClosed)
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="carta"
      // The shortcuts of the page, such as Escape for the map, do not apply here.
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        // A double click on the bottle must not close it.
        if (arrived && !scroll.current?.contains(event.target as Node)) close()
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-x-hidden overflow-y-auto overscroll-contain bg-transparent text-[#3a2113] backdrop:bg-transparent"
    >
      <div ref={shade} className="fixed inset-0 bg-[rgb(10_20_40/.6)]" />
      <div className="relative flex min-h-full items-center justify-center py-4">
        <div ref={scroll} className="relative flex flex-col" style={{ width }}>
          <Roll ref={topRoll} width={width}>
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar la carta"
              className="absolute -top-1 right-0 z-20 flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-ink bg-paper text-ink hover:bg-sand"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-[3] [stroke-linecap:round]">
                <path d="M5 5l14 14M19 5 5 19" />
              </svg>
            </button>
          </Roll>
          <div ref={lowerCut} className="mx-3 overflow-hidden">
            <div ref={upperCut} className="overflow-hidden">
              <div ref={sheet} className="relative">
                {height > 0 && <Paper width={width - 24} height={height} />}
                {height > 0 && <Embers width={width - 24} height={height} />}
                <div ref={text} className="relative px-9 pt-11 pb-10 text-[17px] leading-relaxed font-semibold side:px-14 side:pt-13">
                  <h2 ref={heading} id="carta" tabIndex={-1} className="outline-none pr-8 font-display text-2xl font-extrabold">
                    {letter.greeting}
                  </h2>
                  {letter.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="mt-3">
                      {paragraph}
                    </p>
                  ))}
                  <div className="mt-4 flex items-end justify-between gap-4">
                    <div>
                      <p className="font-display text-3xl leading-tight font-extrabold">{letter.signature}</p>
                      <p className="mt-1 text-base italic">{letter.postscript}</p>
                    </div>
                    <Seal />
                  </div>
                  <a
                    href={`${contacts.email.href}?subject=${encodeURIComponent(letter.replySubject)}`}
                    className={`${primaryButton} mt-4`}
                  >
                    Responder la carta
                  </a>
                </div>
              </div>
            </div>
          </div>
          <Roll ref={bottomRoll} width={width} bottom />
        </div>
      </div>
    </dialog>
  )
}
