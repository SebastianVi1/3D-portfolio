import { Html } from '@react-three/drei/web/Html'

/** Says what a click on an object of the world does. */
export function Hint({ position, children }: { position: [x: number, y: number, z: number]; children: string }) {
  return (
    <Html position={position} center zIndexRange={[10, 0]} wrapperClass="pointer-events-none">
      <div
        aria-hidden
        className="pointer-events-none -translate-y-1/2 rounded-lg bg-ink px-3 pt-1 pb-0.5 font-display text-base font-bold whitespace-nowrap text-paper"
      >
        {children}
      </div>
    </Html>
  )
}
