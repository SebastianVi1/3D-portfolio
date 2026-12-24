import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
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
        <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={`${id}soot`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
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
        <path d={outline} fill="none" stroke="#8f5420" strokeOpacity="0.75" strokeWidth="34" filter={`url(#${id}soft)`} />
        <path d={outline} fill="none" stroke="#2a150b" strokeOpacity="0.9" strokeWidth="15" filter={`url(#${id}soot)`} />
        <path d={outline} fill="none" stroke="#1c0e08" strokeWidth="7" strokeLinejoin="round" />
        {/* Embers that are still alive. */}
        <path
          d={outline}
          fill="none"
          stroke="#ff8b2e"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="9 70 4 38 14 95"
          className="motion-safe:animate-pulse"
        />
        <rect width={width} height={height} fill={`url(#${id}curl)`} />
      </g>
    </svg>
  )
}

/** One end of the sheet, still rolled up. */
function Roll({ width, bottom }: { width: number; bottom?: boolean }) {
  const id = useId()
  const right = width - 15
  return (
    <svg
      aria-hidden
      width={width}
      height={ROLL_HEIGHT}
      className={`relative z-10 block shrink-0 overflow-visible drop-shadow-[0_5px_3px_rgba(40,20,8,.35)] ${bottom ? 'rotate-[0.7deg]' : '-rotate-[0.7deg]'}`}
      style={bottom ? { marginTop: -TUCK } : { marginBottom: -TUCK }}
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
        <filter id={`${id}soot`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <g clipPath={`url(#${id}shape)`}>
        <rect width={width} height={ROLL_HEIGHT} fill={`url(#${id}round)`} />
        <path d={`M40 14H${width * 0.42}M${width * 0.5} 11H${width * 0.58}M${width * 0.6} 38H${width - 60}`} stroke="#8c5f26" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
        <g fill="#2a150b" filter={`url(#${id}soot)`}>
          <ellipse cx="6" cy={bottom ? 40 : 14} rx="26" ry="20" fillOpacity="0.85" />
          <ellipse cx={width * 0.7} cy={bottom ? 52 : -2} rx="34" ry="11" fillOpacity="0.8" />
          <ellipse cx={right} cy={bottom ? 10 : 44} rx="22" ry="15" fillOpacity="0.7" />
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
  const open = useSceneStore((state) => state.letter === 'open')
  const setLetter = useSceneStore((state) => state.setLetter)

  // Leaving the page puts the letter back.
  useEffect(() => () => setLetter('closed'), [setLetter])

  return open && <OpenLetter onClosed={() => setLetter('closed')} />
}

function OpenLetter({ onClosed }: { onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { sheetOpen, done } = useDialog(CONTACT_PATH)
  const closing = useRef(false)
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

  const unroll = useCallback((backwards: boolean) => {
    const full = `${text.current!.offsetHeight}px`
    // It takes over from the letter of the 3D world, where that one ends.
    const { x, y, scale } = letterEntrance(window.innerWidth, window.innerHeight, { sheetOpen, hasDialog: !done })
    const options = { fill: 'both', direction: backwards ? 'reverse' : 'normal' } as const
    return [
      dialog.current!.animate([{ backgroundColor: 'rgb(10 20 40 / 0)' }, { backgroundColor: 'rgb(10 20 40 / .6)' }], { ...options, duration: 450 }),
      scroll.current!.animate(
        [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: 'rotate(1.5deg) scale(1.02)', offset: 0.6 }, { transform: 'none' }],
        { ...options, duration: backwards ? 420 : 900, easing: 'ease-out' },
      ),
      sheet.current!.animate(
        [{ height: `${TUCK * 2}px` }, { height: full }],
        { ...options, duration: backwards ? 420 : 900, delay: backwards ? 0 : 120, easing: 'cubic-bezier(.3,1.25,.5,1)' },
      ),
    ]
  }, [sheetOpen, done])

  useLayoutEffect(() => {
    if (reducedMotion) return
    const animations = unroll(false)
    // Afterwards the sheet follows the size of the text again.
    void Promise.all(animations.map(({ finished }) => finished)).then(
      () => animations.forEach((animation) => animation.cancel()),
      () => {},
    )
    return () => animations.forEach((animation) => animation.cancel())
  }, [reducedMotion, unroll])

  const close = () => {
    if (closing.current) return
    closing.current = true
    if (reducedMotion) return onClosed()
    void Promise.all(unroll(true).map(({ finished }) => finished)).then(onClosed, onClosed)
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
        if (!scroll.current?.contains(event.target as Node)) close()
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-x-hidden overflow-y-auto overscroll-contain bg-[rgb(10_20_40/.6)] text-[#3a2113] backdrop:bg-transparent"
    >
      <div className="flex min-h-full items-center justify-center py-4">
        <div ref={scroll} className="relative flex flex-col" style={{ width }}>
          <Roll width={width} />
          <div ref={sheet} className="relative mx-3 overflow-hidden">
            {height > 0 && <Paper width={width - 24} height={height} />}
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
          <Roll width={width} bottom />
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
        </div>
      </div>
    </dialog>
  )
}
