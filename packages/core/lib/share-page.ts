// The page of a shared game, `/share/<slug>/<id>`: where the link of a post leads, and the pictures that the networks read from it. Pure: the end screen, the routes and the page of the app agree here.

/** The pictures of a shared game: the one the player saw, and the same one in the proportions of a link's preview, whole, on a blur of itself */
export const SHARE_PICTURES = { picture: { width: 1200, height: 900 }, card: { width: 1200, height: 630 } } as const
export type SharePictureKind = keyof typeof SHARE_PICTURES

/** The id of a shared picture: a random uuid, which is all that protects it */
export const SHARE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

/** The most a picture weighs when it is sent, in bytes */
export const SHARE_MAX_BYTES = 2 * 1024 * 1024

/** Path of the page of a shared game, in the language of the player who shares it (English has no prefix) */
export const sharePath = (slug: string, id: string, locale = "en") => `${locale === "en" ? "" : `/${locale}`}/share/${slug}/${id}`

/** Path of one of its pictures, the same in every language */
export const sharePicturePath = (slug: string, id: string, kind: SharePictureKind) => `/share/${slug}/${id}/${kind}`
