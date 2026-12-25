"use client"

import { useState, type FormEvent } from "react"
import { BIO_MAX, DISPLAY_NAME_MAX, bioCharactersLeft, checkBio, checkNickname, initialsOf, type ProfileCity, type ProfileDetails, type ProfileEdit } from "@pbgo/accounts"
import { saveNickname } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { gameRequest } from "@pbgo/core/lib/api"
import { consentIn, NEWSLETTER_CONSENTS } from "@pbgo/core/lib/consents"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@pbgo/ui/platform/avatar"
import { Button } from "@pbgo/ui/platform/button"
import { Checkbox } from "@pbgo/ui/platform/checkbox"
import { CountedTextarea } from "@pbgo/ui/platform/counted-textarea"
import { Field, FieldError, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { Label } from "@pbgo/ui/platform/label"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { cn } from "@pbgo/ui/utils"
import { AuthCard } from "@/components/auth-card"
import { LanguagesField } from "@/components/languages-field"
import { LocationField } from "@/components/location-field"
import { EDIT_PROFILE_TEXTS, profileProblem } from "@/lib/i18n/edit-profile"
import { PROFILE_TEXTS } from "@/lib/i18n/profile"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { WELCOME_TEXTS } from "@/lib/i18n/welcome"
import { setNewsletter } from "@/lib/newsletter"
import { changing } from "@/lib/settings-change"
import { messageOf } from "@/lib/table-door"

/**
 * The card of a new account's first page (`/me/welcome`), wider than the sign-in's and with no title in sight: its picture at the left of its username, the one thing it needs, then a short bio, its city and the languages it speaks, which can all be left empty and say so (the Edit profile window has them, and the rest, for later), and the box of the newsletter,
 * unticked, for an account that has an address. One button saves what was filled in (`POST /api/hub/profile`, whole or not at all) and goes on to `next` with a whole page load, as a sign-in does.
 */
export function WelcomeForm({
  next,
  nickname,
  avatarUrl,
  details,
  spoken,
  countries,
  cities,
  newsletter,
  demo,
}: {
  next: string
  /** The name the account came with; empty when it is only the start of an e-mail address. */
  nickname: string
  avatarUrl: string | null
  details: ProfileDetails
  /** The browser's language, which the languages start with when the profile has none: the member sees it there and can take it away. */
  spoken: string | null
  countries: readonly { code: string; name: string }[]
  /** The search of a city is on: without it there is no City field. */
  cities: boolean
  /** The account has an address: the newsletter can be offered. */
  newsletter: boolean
  demo: boolean
}) {
  const locale = useSiteLocale()
  const words = WELCOME_TEXTS[locale]
  const t = EDIT_PROFILE_TEXTS[locale]
  const goOnLabel = useGamePageTexts().continue
  const [name, setName] = useState(nickname)
  const [languages, setLanguages] = useState<string[]>(details.languages.length > 0 || spoken === null ? details.languages : [spoken])
  const [country, setCountry] = useState<string | null>(details.country)
  const [city, setCity] = useState<ProfileCity | null>(details.city)
  const [bio, setBio] = useState(details.bio ?? "")
  const [news, setNews] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const checkedBio = checkBio(bio)
  const bioProblem = checkedBio.ok ? null : profileProblem(checkedBio.problem, t)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const checkedName = checkNickname(name)
    if (!checkedName.ok) return setNameError(profileProblem(checkedName.problem, t))
    if (!checkedBio.ok) return
    // Only what the page changes is sent: what was left as it came is never rewritten
    const edit: ProfileEdit = {}
    if (checkedName.nickname !== nickname) edit.nickname = checkedName.nickname
    if (country !== details.country) edit.country = country
    if (city?.name !== details.city?.name || city?.country !== details.city?.country) edit.city = city
    if (checkedBio.bio !== details.bio) edit.bio = checkedBio.bio
    if (languages.join() !== details.languages.join()) edit.languages = languages
    setError(null)
    setPending(true)
    try {
      if (Object.keys(edit).length > 0) await gameRequest("/api/hub/profile", { method: "POST", body: JSON.stringify(edit) })
    } catch (failure) {
      setPending(false)
      setError(messageOf(failure))
      return
    }
    // The account's own copy, for the navbar: the profile has the username already, so one that cannot be written holds nobody back
    if (edit.nickname !== undefined) await changing(demo, () => saveNickname(checkedName.nickname))
    // Nor does the newsletter: the settings have its switch
    if (news) await setNewsletter(true, locale, "signup").catch(() => undefined)
    trackClient(
      "profile_updated",
      {
        from: "welcome",
        nickname: edit.nickname !== undefined,
        tag: false,
        pronouns: false,
        country: edit.country !== undefined,
        city: edit.city !== undefined,
        favorites: false,
        bio: edit.bio !== undefined,
        languages: edit.languages !== undefined,
      },
      { instant: true },
    )
    window.location.assign(next)
  }

  const optional = <span className="font-normal text-muted-foreground">{words.optional}</span>

  return (
    <AuthCard aria-labelledby="welcome-title" className="max-w-2xl">
      <h1 id="welcome-title" className="sr-only">
        {words.title}
      </h1>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={submit} noValidate aria-busy={pending} className="flex flex-col gap-6">
        <div className="flex items-start gap-4">
          <Avatar className="size-20">
            {avatarUrl && <AvatarImage src={avatarUrl} alt="" referrerPolicy="no-referrer" />}
            <AvatarFallback className="ph-mask text-2xl">{initialsOf(name)}</AvatarFallback>
          </Avatar>
          <Field className="min-w-0 flex-1" data-invalid={nameError ? true : undefined}>
            <FieldLabel htmlFor="welcome-name">{t.username}</FieldLabel>
            <Input
              id="welcome-name"
              className="ph-mask h-12"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setNameError(null)
              }}
              maxLength={DISPLAY_NAME_MAX}
              autoComplete="nickname"
              // A field called username is where a password manager offers a login: this one is not it
              data-1p-ignore
              data-lpignore="true"
              disabled={pending}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "welcome-name-error" : undefined}
            />
            <FieldError id="welcome-name-error">{nameError}</FieldError>
          </Field>
        </div>
        <Field data-invalid={bioProblem ? true : undefined}>
          <FieldLabel htmlFor="welcome-bio">
            {PROFILE_TEXTS[locale].bio} {optional}
          </FieldLabel>
          <CountedTextarea
            id="welcome-bio"
            className="ph-mask"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            left={bioCharactersLeft(bio)}
            // Room over the limit, so that the counter can go below zero and the field can say why the bio is refused
            maxLength={BIO_MAX * 2}
            rows={2}
            placeholder={t.bioHint}
            disabled={pending}
            aria-invalid={bioProblem ? true : undefined}
            aria-describedby={bioProblem ? "welcome-bio-error" : undefined}
          />
          <FieldError id="welcome-bio-error">{bioProblem}</FieldError>
        </Field>
        <div className={cn("grid gap-6", cities && "sm:grid-cols-2")}>
          {cities && (
            <Field>
              <FieldLabel htmlFor="welcome-location">
                {words.city.label} {optional}
              </FieldLabel>
              <LocationField
                id="welcome-location"
                country={country}
                city={city}
                countries={countries}
                cities
                cityOnly={words.city}
                disabled={pending}
                onChange={(place) => {
                  setCountry(place.country)
                  setCity(place.city)
                }}
              />
            </Field>
          )}
          <Field>
            <FieldLabel>
              {t.languages} {optional}
            </FieldLabel>
            <LanguagesField value={languages} onChange={setLanguages} disabled={pending} />
          </Field>
        </div>
        {newsletter && (
          <div className="mb-2 flex items-start gap-3">
            <Checkbox id="welcome-newsletter" checked={news} onCheckedChange={(value) => setNews(value === true)} disabled={pending} className="mt-0.5" />
            <Label htmlFor="welcome-newsletter" className="text-sm leading-snug font-normal text-muted-foreground">
              {consentIn(NEWSLETTER_CONSENTS, locale)}
            </Label>
          </div>
        )}
        <Button type="submit" size="xl" className="w-full" disabled={pending || name.trim() === "" || bioProblem !== null}>
          {pending && <Spinner data-icon="inline-start" />}
          {goOnLabel}
        </Button>
      </form>
    </AuthCard>
  )
}
