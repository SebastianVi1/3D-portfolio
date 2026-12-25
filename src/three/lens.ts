/** Vertical field of view, in degrees. Narrow screens need a wider lens to fit the islands. */
export const lensFor = (portrait: boolean) => (portrait ? 70 : 38)
