import { type MatLayer, tableMotif } from "@pbgo/table"

/** The motif over the cloth, tone on tone; none while its picture loads */
export const motifOf = (picture: HTMLImageElement | null): MatLayer | null => tableMotif(picture)
