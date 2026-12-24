import { useEffect, useId, useRef, type ReactNode, type Ref } from 'react'
import { registerBubble } from '../bubblePosition'
import { useReducedMotion } from '../useReducedMotion'
import { primaryButton } from './ui'

interface Props {
  speaker: string
  line: string
  /** Position of the line in the dialog, from 1. */
  step: number
  total: number
  /** The element with the line, which the sheet animation starts from. */
  lineRef?: Ref<HTMLParagraphElement>
  skipLabel: string
  endLabel: string
  onNext: () => void
  onSkip: () => void
}

/** The speech bubble of a character. The 3D scene keeps it above the character's head. */
export function Bubble({ speaker, line, step, total, lineRef, skipLabel, endLabel, onNext, onSkip }: Props) {
  const nextButton = useRef<HTMLButtonElement>(null)
  const lineId = useId()
  const last = step === total

  // Enter and Space continue the dialog, unless the visitor is busy elsewhere or has just opened the site.
  useEffect(() => {
    const active = document.activeElement
    const free = !active || active === document.body || active.tagName === 'H1'
    if (free && navigator.userActivation?.hasBeenActive) nextButton.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' && !event.repeat && !event.altKey && !event.metaKey && !event.ctrlKey) onNext()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onNext])

  return (
    <BubbleCard speaker={speaker} line={line} className="w-[min(370px,calc(100%-24px))] short:w-[min(350px,calc(50%-24px))]">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-display text-lg leading-tight font-bold text-sea">{speaker}</p>
        <p className="text-sm text-ink-soft">
          <span className="sr-only">Parte </span>
          {step} de {total}
        </p>
      </div>
      <div aria-live="polite">
        <p id={lineId} ref={lineRef} className="mt-1 text-[17px] leading-snug short:text-[15px]">
          {line}
        </p>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-4 short:mt-1.5">
        {last ? (
          <span />
        ) : (
          <button type="button" onClick={onSkip} className="min-h-11 cursor-pointer font-bold text-sea underline underline-offset-4">
            {skipLabel}
          </button>
        )}
        <button ref={nextButton} type="button" aria-describedby={lineId} onClick={onNext} className={`${primaryButton} cursor-pointer`}>
          {last ? endLabel : 'Siguiente'}
        </button>
      </div>
    </BubbleCard>
  )
}

interface RemarkProps {
  speaker: string
  line: string
  /** On phones it goes under the character, over the sheet, and is as low as possible. */
  flat?: boolean
}

/** A short comment of a character, outside its dialog. It lets the pointer through to the 3D world. */
export function Remark({ speaker, line, flat = false }: RemarkProps) {
  return (
    <BubbleCard speaker={speaker} line={line} flat={flat} className={`pointer-events-none side:w-max side:max-w-[232px] short:max-w-[190px] ${flat ? 'z-30 w-[calc(100%-24px)] side:z-10' : 'w-max max-w-[232px]'}`}>
      <p aria-live="polite" className={`leading-snug side:text-balance side:text-[17px] short:text-[14px] ${flat ? 'text-[15px]' : 'text-[17px] text-balance'}`}>
        {line}
      </p>
    </BubbleCard>
  )
}

interface CardProps {
  speaker: string
  /** The card bounces when it changes. */
  line: string
  className: string
  flat?: boolean
  children: ReactNode
}

function BubbleCard({ speaker, line, className, flat = false, children }: CardProps) {
  const card = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (reducedMotion) return
    card.current?.animate([{ transform: 'scale(0.85)', opacity: 0.3 }, { transform: 'scale(1.03)', opacity: 1 }, { transform: 'none' }], {
      duration: 320,
      easing: 'ease-out',
    })
  }, [line, reducedMotion])

  return (
    <section ref={registerBubble} aria-label={`${speaker} dice`} className={`group absolute top-0 left-0 opacity-0 ${flat ? '' : 'z-10'} ${className}`}>
      <div
        ref={card}
        style={{ transformOrigin: 'var(--tail) 100%' }}
        className={`rounded-3xl border-2 border-ink bg-paper px-5 side:pt-3.5 side:pb-3 short:px-4 short:pt-2 short:pb-2 ${flat ? 'pt-1.5 pb-1.5' : 'pt-3.5 pb-3'}`}
      >
        {children}
        <span
          aria-hidden
          className="absolute -bottom-[9px] left-(--tail) size-4 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-ink bg-paper group-data-below:-top-[9px] group-data-below:bottom-auto group-data-below:rotate-225"
        />
      </div>
    </section>
  )
}
