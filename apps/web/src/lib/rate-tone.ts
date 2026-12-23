/** The colour a share of wins is written in: red under 40%, green from 60%, the text's own between, and for none. */
export const rateTone = (rate: number | null): string | undefined => (rate === null ? undefined : rate < 40 ? "text-destructive" : rate >= 60 ? "text-success" : undefined)
