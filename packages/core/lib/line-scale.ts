/** How small the letters of a line may get before it goes on under itself instead */
export const LINE_SCALE_MIN = 0.76

/** How much a line `length` pixels long shrinks to hold in `room`: never grown, and `wraps` when it would have to be smaller than `LINE_SCALE_MIN` */
export function lineScale(room: number, length: number): { scale: number; wraps: boolean } {
  if (!(room > 0) || !(length > 0) || length <= room) return { scale: 1, wraps: false }
  // a hair under, so that the rounding of a letter never puts it over
  const scale = Math.floor((room / length) * 100) / 100
  return scale < LINE_SCALE_MIN ? { scale: 1, wraps: true } : { scale, wraps: false }
}
