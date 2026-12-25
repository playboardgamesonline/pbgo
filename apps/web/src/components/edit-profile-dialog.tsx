"use client"

import { useRouter } from "next/navigation"
import { useMemo, useState, type FormEvent } from "react"
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  FAVORITES_MAX,
  PRONOUNS,
  bioCharactersLeft,
  checkBio,
  checkNickname,
  checkTag,
  nicknameCharactersLeft,
  profilePath,
  tagText,
  type AvatarId,
  type ProfileCity,
  type ProfileDetails,
  type ProfileEdit,
  type Pronouns,
} from "@pbgo/accounts"
import { saveAvatar, saveNickname, useAccount } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { ApiClientError, gameRequest } from "@pbgo/core/lib/api"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import type { ComboboxOption } from "@pbgo/ui/platform/combobox"
import { CountedTextarea } from "@pbgo/ui/platform/counted-textarea"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { FavoriteMarkIcon } from "@pbgo/ui/platform/favorite-mark"
import { Field, FieldError, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { MultiSelect } from "@pbgo/ui/platform/multi-select"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@pbgo/ui/platform/select"
import { toast } from "@pbgo/ui/platform/sonner"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { AvatarField } from "@/components/avatar-field"
import { LanguagesField } from "@/components/languages-field"
import { LocationField } from "@/components/location-field"
import { changing, failureOf } from "@/lib/settings-change"
import { messageOf } from "@/lib/table-door"
import { EDIT_PROFILE_TEXTS, profileProblem } from "@/lib/i18n/edit-profile"
import { FAVORITE_TEXTS } from "@/lib/i18n/favorites"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { useSiteLocale } from "@/lib/i18n/site-locale"
import type { GameSuggestion } from "@/lib/game-suggestions"
import { rememberOwnHandle } from "@/lib/use-own-handle"

/** What a select cannot say with an empty value: no pronouns. */
const NO_PRONOUNS = "none"

/** What the analytics are told of a refusal: the ways the profile route says no (a favourite that is not a game is one more way to be invalid). */
const REFUSALS: Record<string, "taken" | "invalid" | "unavailable"> = { PROFILE_TAKEN: "taken", PROFILE_INVALID: "invalid", PROFILE_GAME_UNKNOWN: "invalid", PROFILE_CITY_UNKNOWN: "invalid", PROFILE_UNAVAILABLE: "unavailable" }

/** The same entries in the same order: the favourites and the languages are lists that a member orders. */
const sameList = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((entry, index) => entry === b[index])

type Saved = { nickname: string; tag: number } & ProfileDetails

const sameCity = (a: ProfileCity | null, b: ProfileCity | null): boolean => a?.name === b?.name && a?.country === b?.country

/**
 * The Edit profile window of a member's own profile (`/me/profile` and their public page): their username and tag, their pronouns (a list), where they are (`LocationField`: a city, searched at Geoapify and never typed, or a country alone), up to five games of the catalog that their profile shows (with their covers; the ones they starred and the ones they play the most are suggested, and come first in the list), a short bio and the languages they speak (`LanguagesField`: chips). One Save sends
 * what changed, and only that, to `POST /api/hub/profile`, which keeps it whole or not at all: the pair that somebody else has is told in place and nothing else is changed. The window closes on Save and the page behind it is drawn again (on the public page, the new
 * address when the pair changed). The account keeps a copy of the username for the navbar (`saveNickname`). The picture is the provider's or one of the platform's characters (`AvatarField`), which the account keeps (`saveAvatar`) and the database copies to the profile. `address` says which page the member is on.
 */
export function EditProfileDialog({
  nickname,
  tag,
  avatar,
  ownPicture,
  details,
  games,
  suggestions,
  countries,
  cities,
  demo,
  address,
}: {
  nickname: string
  tag: number
  /** The character the member wears, or null for their provider's picture. */
  avatar: AvatarId | null
  /** The picture their provider gives, if it gives one. */
  ownPicture: string | null
  details: ProfileDetails
  /** Every game of the catalog, as a favourite can be picked: its slug, its name and its small cover. */
  games: readonly ComboboxOption[]
  /** The games to suggest for the profile, the best first: the ones the member starred, then the ones they play. */
  suggestions: readonly GameSuggestion[]
  countries: readonly { code: string; name: string }[]
  /** The search of a city is on (the server has the key of Geoapify): without it the Location field searches countries only. */
  cities: boolean
  demo: boolean
  address: "me" | "player"
}) {
  const router = useRouter()
  const locale = useSiteLocale()
  const editLabel = PROFILE_TEXTS[locale].editProfile
  const favoritesLabel = PROFILE_TEXTS[locale].favorites
  const words = FAVORITE_TEXTS[locale]
  const t = EDIT_PROFILE_TEXTS[locale]
  const session = useAccount()
  const [saved, setSaved] = useState<Saved>({ nickname, tag, ...details })
  const [savedPicture, setSavedPicture] = useState(avatar)
  const [picture, setPicture] = useState(avatar)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(nickname)
  const [tagValue, setTagValue] = useState(tagText(tag))
  const [pronouns, setPronouns] = useState<Pronouns | null>(details.pronouns)
  const [country, setCountry] = useState<string | null>(details.country)
  const [city, setCity] = useState<ProfileCity | null>(details.city)
  const [favorites, setFavorites] = useState<string[]>(details.favoriteGames)
  const [bio, setBio] = useState(details.bio ?? "")
  const [languages, setLanguages] = useState<string[]>(details.languages)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  // The suggestions open the list of the games too, in their order, ahead of the rest of the catalog
  const orderedGames = useMemo(() => {
    const place = new Map(suggestions.map(({ slug }, index) => [slug, index]))
    return [...games].sort((a, b) => (place.get(a.value) ?? place.size) - (place.get(b.value) ?? place.size))
  }, [games, suggestions])
  const suggested = useMemo(() => suggestions.map(({ slug, starred }) => ({ value: slug, mark: starred ? <FavoriteMarkIcon on className="size-4 shrink-0" /> : undefined })), [suggestions])

  const checkedName = checkNickname(name)
  const checkedTag = checkTag(tagValue)
  const checkedBio = checkBio(bio)
  const nameProblem = checkedName.ok ? null : profileProblem(checkedName.problem, t)
  const tagProblem = checkedTag.ok ? null : profileProblem(checkedTag.problem, t)
  const bioProblem = checkedBio.ok ? null : profileProblem(checkedBio.problem, t)

  // Only what changed is sent: a field the member did not touch is never rewritten
  const edit: ProfileEdit = {}
  if (checkedName.ok && checkedName.nickname !== saved.nickname) edit.nickname = checkedName.nickname
  if (checkedTag.ok && checkedTag.tag !== saved.tag) edit.tag = checkedTag.tag
  if (pronouns !== saved.pronouns) edit.pronouns = pronouns
  if (country !== saved.country) edit.country = country
  if (!sameCity(city, saved.city)) edit.city = city
  if (!sameList(favorites, saved.favoriteGames)) edit.favoriteGames = favorites
  if (checkedBio.ok && checkedBio.bio !== saved.bio) edit.bio = checkedBio.bio
  if (!sameList(languages, saved.languages)) edit.languages = languages
  const newPicture = picture !== savedPicture
  const newFields = Object.keys(edit).length > 0
  const canSave = checkedName.ok && checkedTag.ok && checkedBio.ok && (newFields || newPicture)

  function toggle(next: boolean) {
    setOpen(next)
    if (next) {
      setName(saved.nickname)
      setPicture(savedPicture)
      setTagValue(tagText(saved.tag))
      setPronouns(saved.pronouns)
      setCountry(saved.country)
      setCity(saved.city)
      setFavorites(saved.favoriteGames)
      setBio(saved.bio ?? "")
      setLanguages(saved.languages)
      setError(null)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave || pending || !checkedName.ok || !checkedTag.ok || !checkedBio.ok) return
    setError(null)
    setPending(true)
    try {
      if (newFields) await gameRequest("/api/hub/profile", { method: "POST", body: JSON.stringify(edit) })
    } catch (failure) {
      setPending(false)
      const reason = failure instanceof ApiClientError ? REFUSALS[failure.code] : undefined
      if (reason) trackClient("profile_update_refused", { reason })
      setError(messageOf(failure))
      return
    }
    if (newPicture) {
      const refused = failureOf(await changing(demo, () => saveAvatar(picture)))
      if (refused !== null) {
        setPending(false)
        setError(refused)
        return
      }
      setSavedPicture(picture)
    }
    const next: Saved = {
      nickname: edit.nickname ?? saved.nickname,
      tag: edit.tag ?? saved.tag,
      pronouns: edit.pronouns === undefined ? saved.pronouns : edit.pronouns,
      country: edit.country === undefined ? saved.country : edit.country,
      city: edit.city === undefined ? saved.city : edit.city,
      favoriteGames: edit.favoriteGames ?? saved.favoriteGames,
      bio: edit.bio === undefined ? saved.bio : edit.bio,
      languages: edit.languages ?? saved.languages,
    }
    // The account keeps a copy of the username for the navbar: the profile is changed already, so a copy that cannot be written is no reason to say the change failed
    if (edit.nickname !== undefined) await changing(demo, () => saveNickname(next.nickname))
    if (edit.nickname !== undefined || edit.tag !== undefined) {
      // The account menu and the head of the panel say the new pair at once
      if (session.status === "signed-in") rememberOwnHandle(session.account.id, { nickname: next.nickname, tag: next.tag })
    }
    trackClient("profile_updated", {
      from: "editor",
      avatar: newPicture,
      nickname: edit.nickname !== undefined,
      tag: edit.tag !== undefined,
      pronouns: edit.pronouns !== undefined,
      country: edit.country !== undefined,
      city: edit.city !== undefined,
      favorites: edit.favoriteGames !== undefined,
      bio: edit.bio !== undefined,
      languages: edit.languages !== undefined,
    })
    setSaved(next)
    setPending(false)
    setOpen(false)
    toast.success(t.saved)
    // The public page is at the member's handle: when the handle changed, the page behind the window has to move to the new one
    if (address === "player" && (edit.nickname !== undefined || edit.tag !== undefined)) router.replace(profilePath({ nickname: next.nickname, tag: next.tag }, "account"))
    else router.refresh()
  }

  const left = nicknameCharactersLeft(name)
  return (
    <>
      <Button variant="outline" onClick={() => toggle(true)}>
        {editLabel}
      </Button>
      <Dialog open={open} onOpenChange={(next) => !pending && toggle(next)}>
        <DialogContent aria-describedby={undefined} className="max-h-svh overflow-y-auto sm:max-w-lg">
          <form onSubmit={submit} noValidate aria-busy={pending} className="grid gap-6">
            <DialogHeader>
              <DialogTitle>{editLabel}</DialogTitle>
            </DialogHeader>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-5">
              <div className="flex items-start gap-4">
                <AvatarField
                  value={picture}
                  own={ownPicture}
                  name={name}
                  onChange={(next) => {
                    setPicture(next)
                    setError(null)
                  }}
                  disabled={pending}
                  className="size-16 sm:size-20"
                />
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Field className="min-w-0 flex-1" data-invalid={nameProblem ? true : undefined}>
                    <div className="flex items-center justify-between gap-3">
                      <FieldLabel htmlFor="profile-name">{t.username}</FieldLabel>
                      {/* On a phone the picture takes the room: the counter comes only once the name is too long */}
                      <span className={left < 0 ? "text-xs tabular-nums text-destructive" : "text-xs tabular-nums text-muted-foreground max-sm:sr-only"}>
                        {left}
                        <span className="sr-only"> {t.charactersLeft}</span>
                      </span>
                    </div>
                    <Input
                      id="profile-name"
                      className="ph-mask"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value)
                        setError(null)
                      }}
                      // A little room over the limit, so that the counter can go below zero and the field can say why the name is refused
                      maxLength={DISPLAY_NAME_MAX * 2}
                      autoComplete="nickname"
                      // A field called username is where a password manager offers a login: this one is not it
                      data-1p-ignore
                      data-lpignore="true"
                      disabled={pending}
                      aria-invalid={nameProblem ? true : undefined}
                      aria-describedby={nameProblem ? "profile-name-error" : undefined}
                    />
                    <FieldError id="profile-name-error">{nameProblem}</FieldError>
                  </Field>
                  <Field className="w-20 shrink-0 sm:w-28" data-invalid={tagProblem ? true : undefined}>
                    <FieldLabel htmlFor="profile-tag">{t.tag}</FieldLabel>
                    <Input
                      id="profile-tag"
                      className="ph-mask tabular-nums"
                      value={tagValue}
                      onChange={(event) => {
                        setTagValue(event.target.value)
                        setError(null)
                      }}
                      inputMode="numeric"
                      maxLength={5}
                      autoComplete="off"
                      data-1p-ignore
                      data-lpignore="true"
                      disabled={pending}
                      aria-invalid={tagProblem ? true : undefined}
                      aria-describedby={tagProblem ? "profile-tag-error" : undefined}
                    />
                    <FieldError id="profile-tag-error">{tagProblem}</FieldError>
                  </Field>
                </div>
              </div>

              <Field>
                <FieldLabel htmlFor="profile-pronouns">{t.pronouns}</FieldLabel>
                <Select
                  value={pronouns ?? NO_PRONOUNS}
                  onValueChange={(value) => {
                    setPronouns(value === NO_PRONOUNS ? null : (value as Pronouns))
                    setError(null)
                  }}
                  disabled={pending}
                >
                  <SelectTrigger id="profile-pronouns" className="ph-mask w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" align="start">
                    {PRONOUNS.map((entry) => (
                      <SelectItem key={entry.value} value={entry.value}>
                        {entry.label}
                      </SelectItem>
                    ))}
                    <SelectItem value={NO_PRONOUNS}>{t.none}</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="profile-location">{t.location}</FieldLabel>
                <LocationField
                  id="profile-location"
                  country={country}
                  city={city}
                  countries={countries}
                  cities={cities}
                  disabled={pending}
                  onChange={(place) => {
                    // A city comes with its country, and a country picked alone leaves no city
                    setCountry(place.country)
                    setCity(place.city)
                    setError(null)
                  }}
                />
              </Field>

              <Field>
                <FieldLabel id="profile-favorites-label">{favoritesLabel}</FieldLabel>
                <MultiSelect
                  options={orderedGames}
                  value={favorites}
                  onValueChange={(next) => {
                    setFavorites(next)
                    setError(null)
                  }}
                  max={FAVORITES_MAX}
                  placeholder={words.pick}
                  searchPlaceholder={words.search}
                  empty={words.noMatch}
                  counter={(count, max) => `${count}/${max}`}
                  suggestions={suggested}
                  suggestionsLabel={words.suggestions}
                  disabled={pending}
                  aria-label={favoritesLabel}
                />
              </Field>

              <Field data-invalid={bioProblem ? true : undefined}>
                <FieldLabel htmlFor="profile-bio">{PROFILE_TEXTS[locale].bio}</FieldLabel>
                <CountedTextarea
                  id="profile-bio"
                  className="ph-mask"
                  value={bio}
                  onChange={(event) => {
                    setBio(event.target.value)
                    setError(null)
                  }}
                  left={bioCharactersLeft(bio)}
                  // Room over the limit, so that the counter can go below zero and the field can say why the bio is refused
                  maxLength={BIO_MAX * 2}
                  rows={3}
                  placeholder={t.bioHint}
                  disabled={pending}
                  aria-invalid={bioProblem ? true : undefined}
                  aria-describedby={bioProblem ? "profile-bio-error" : undefined}
                />
                <FieldError id="profile-bio-error">{bioProblem}</FieldError>
              </Field>

              <Field>
                <FieldLabel id="profile-languages-label">{t.languages}</FieldLabel>
                <LanguagesField
                  value={languages}
                  onChange={(next) => {
                    setLanguages(next)
                    setError(null)
                  }}
                  disabled={pending}
                />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" disabled={pending} onClick={() => toggle(false)}>
                {t.cancel}
              </Button>
              <Button type="submit" disabled={!canSave || pending}>
                {pending && <Spinner />}
                {t.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
