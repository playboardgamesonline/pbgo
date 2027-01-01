import "server-only"
import { countryOptions, type Account } from "@pbgo/accounts"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { getCatalog } from "@pbgo/catalog/server"
import { citySearchAvailable } from "@pbgo/core/server/geoapify"
import { EditProfileDialog } from "@/components/edit-profile-dialog"
import { memberLocale } from "@/lib/i18n/member-locale"
import { gameSuggestions } from "@/lib/game-suggestions"
import { gameThumb } from "@/lib/game-thumb"
import type { ProfileHead } from "@/lib/profile-data"

/**
 * The Edit profile button of a member's own profile, which opens the window that edits it (`EditProfileDialog`). It gives the window what only the server can: every game of the catalog with its small cover, the ones to suggest for the profile (`gameSuggestions`: the starred ones and the ones they play), and the countries with their names in the language of the member, drawn once here so that the
 * browser never draws a name of its own for the same code. The Location field searches cities only when the search of a city is on (the key of Geoapify is set: `citySearchAvailable`), and is a search of countries without it. A profile that has no tag (the database cannot be read, or has not got the profiles yet) cannot be edited and has no button: nothing would be saved.
 */
export async function EditProfileButton({ head, account, address }: { head: ProfileHead; account: Account; address: "me" | "player" }) {
  if (head.tag === null) return null
  const locale = await memberLocale()
  const [{ entries }, suggestions] = await Promise.all([getCatalog(locale), gameSuggestions(account)])
  const games = entries.map((entry) => ({ value: entry.slug, label: entry.game.name, cover: gameThumb(entry.game) }))
  return <EditProfileDialog nickname={head.nickname} tag={head.tag} avatar={account.avatar} ownPicture={account.providerAvatarUrl} details={head.details} games={games} suggestions={suggestions} countries={countryOptions(locale)} cities={citySearchAvailable()} demo={isDemoAccount(account)} address={address} />
}
