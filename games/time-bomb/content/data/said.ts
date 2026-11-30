/** A name in the languages that have a source, French and English. Spanish and German are left out: gaps for the Studio, never a translation the seed cannot source. */
export type Said = { fr: string; en: string }

/** A `localeString` of the shared Studio schema with the languages that have a text. The content kit's `localeString` refuses an empty language; here Spanish and German stay empty on purpose. */
export const localeStringOf = ({ fr, en }: Said) => ({ _type: "localeString" as const, fr, en })
