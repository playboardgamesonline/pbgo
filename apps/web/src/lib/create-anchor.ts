import { localizedPath, type SiteLocale } from "./i18n/locales"

/** The name by which the links of a game's page reach the space beside the open tables, where a table is opened or the visitor's lobby is: the `id` that `anchored` of `GamePlay` sets. */
export const CREATE_ANCHOR = "create-a-game"

/** The page that opens a table of a game, under `lg`, where the game's page has no room for the space beside its tables: `/game/skyjo/new`, `/fr/game/skyjo/new`. A table's code has six characters, so none is `new` (`create` could be one). */
export const createTablePath = (slug: string, locale: SiteLocale): string => localizedPath(`/game/${slug}/new`, locale)

/** The game's page at the visitor's lobby. */
export const lobbyPath = (slug: string, locale: SiteLocale): string => `${localizedPath(`/game/${slug}`, locale)}#${CREATE_ANCHOR}`
