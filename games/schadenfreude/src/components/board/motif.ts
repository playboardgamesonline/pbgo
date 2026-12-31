import type { MatLayer } from "@pbgo/table"

/**
 * The texture of the table: the backgrounds of the game's own cards (their paint, their scratches, the ghosts of their engraved lines) laid over one another in one square that repeats with no seam, lighter and darker than the cloth's red and never another colour (the
 * owner, 2026-12-31, in place of a pattern of small figures). It is a surface and no pattern, so it is laid stronger than the motifs of the house (`tableMotif`). None while its picture loads
 */
export const textureOf = (picture: HTMLImageElement | null): MatLayer | null => (picture ? { kind: "picture", picture, opacity: 0.4 } : null)
