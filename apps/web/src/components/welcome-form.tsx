"use client"

import { useState, type FormEvent } from "react"
import { DISPLAY_NAME_MAX, checkNickname, checkTag, tagText, type AvatarId, type ProfileEdit } from "@pbgo/accounts"
import { saveAvatar, saveNickname } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { gameRequest } from "@pbgo/core/lib/api"
import { consentIn, NEWSLETTER_CONSENTS } from "@pbgo/core/lib/consents"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { Checkbox } from "@pbgo/ui/platform/checkbox"
import { Field, FieldError, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { Label } from "@pbgo/ui/platform/label"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { AuthCard } from "@/components/auth-card"
import { AvatarField } from "@/components/avatar-field"
import { EDIT_PROFILE_TEXTS, profileProblem } from "@/lib/i18n/edit-profile"
import { useGamePageTexts, useSiteLocale } from "@/lib/i18n/site-locale"
import { WELCOME_TEXTS } from "@/lib/i18n/welcome"
import { setNewsletter } from "@/lib/newsletter"
import { changing } from "@/lib/settings-change"
import { messageOf } from "@/lib/table-door"

/**
 * The card of a new account's first page (`/me/welcome`): its title, its picture in the middle with the button that draws another one (`AvatarField`), then its username and the tag that comes with it, side by side, and the box of the newsletter, never ticked for anybody. The rest of a profile is in the Edit profile window. One button saves
 * what changed (`POST /api/hub/profile`, whole or not at all) and goes on to `next` with a whole page load, as a sign-in does.
 */
export function WelcomeForm({
  next,
  nickname,
  tag,
  avatar,
  startsOn,
  ownPicture,
  newsletter,
  demo,
}: {
  next: string
  /** The name the account came with; empty when it is only the start of an e-mail address. */
  nickname: string
  /** The tag the account was given. */
  tag: number
  /** The character the account wears already; null for its provider's picture, or none. */
  avatar: AvatarId | null
  /** The one the page starts with. */
  startsOn: AvatarId | null
  /** The picture the provider gave, if it gave one. */
  ownPicture: string | null
  /** The account has an address: the newsletter can be offered. */
  newsletter: boolean
  demo: boolean
}) {
  const locale = useSiteLocale()
  const words = WELCOME_TEXTS[locale]
  const t = EDIT_PROFILE_TEXTS[locale]
  const goOnLabel = useGamePageTexts().continue
  const [name, setName] = useState(nickname)
  const [tagValue, setTagValue] = useState(tagText(tag))
  const [picture, setPicture] = useState<AvatarId | null>(startsOn)
  const [nameError, setNameError] = useState<string | null>(null)
  const [tagError, setTagError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [news, setNews] = useState(false)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const checkedName = checkNickname(name)
    const checkedTag = checkTag(tagValue)
    if (!checkedName.ok) setNameError(profileProblem(checkedName.problem, t))
    if (!checkedTag.ok) setTagError(profileProblem(checkedTag.problem, t))
    if (!checkedName.ok || !checkedTag.ok) return
    // Only what the page changes is sent: what was left as it came is never rewritten
    const edit: ProfileEdit = {}
    if (checkedName.nickname !== nickname) edit.nickname = checkedName.nickname
    if (checkedTag.tag !== tag) edit.tag = checkedTag.tag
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
    // Nor does the picture: the Edit profile window has the same choice
    if (picture !== avatar) await changing(demo, () => saveAvatar(picture))
    // Nor does the newsletter: the settings have its switch
    if (news && !demo) await setNewsletter(true, locale, "signup").catch(() => undefined)
    trackClient(
      "profile_updated",
      {
        from: "welcome",
        avatar: picture !== avatar,
        nickname: edit.nickname !== undefined,
        tag: edit.tag !== undefined,
        pronouns: false,
        country: false,
        city: false,
        favorites: false,
        bio: false,
        languages: false,
      },
      { instant: true },
    )
    window.location.assign(next)
  }

  return (
    <AuthCard aria-labelledby="welcome-title">
      <h1 id="welcome-title" className="mb-8 text-center font-heading text-2xl text-balance sm:text-3xl">
        {words.title}
      </h1>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={submit} noValidate aria-busy={pending} className="flex flex-col gap-6">
        <AvatarField value={picture} own={ownPicture} name={name} onChange={setPicture} disabled={pending} className="mx-auto size-28" />
        <div className="flex items-start gap-3">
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
          <Field className="w-24 shrink-0" data-invalid={tagError ? true : undefined}>
            <FieldLabel htmlFor="welcome-tag">{t.tag}</FieldLabel>
            <Input
              id="welcome-tag"
              className="ph-mask h-12 tabular-nums"
              value={tagValue}
              onChange={(event) => {
                setTagValue(event.target.value)
                setTagError(null)
              }}
              inputMode="numeric"
              maxLength={5}
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
              disabled={pending}
              aria-invalid={tagError ? true : undefined}
              aria-describedby={tagError ? "welcome-tag-error" : undefined}
            />
            <FieldError id="welcome-tag-error">{tagError}</FieldError>
          </Field>
        </div>
        {newsletter && (
          <div className="flex items-start gap-3">
            <Checkbox id="welcome-newsletter" checked={news} onCheckedChange={(value) => setNews(value === true)} disabled={pending} className="mt-0.5" />
            <Label htmlFor="welcome-newsletter" className="text-sm leading-snug font-normal text-muted-foreground">
              {consentIn(NEWSLETTER_CONSENTS, locale)}
            </Label>
          </div>
        )}
        <Button type="submit" size="xl" className="w-full" disabled={pending || name.trim() === ""}>
          {pending && <Spinner data-icon="inline-start" />}
          {goOnLabel}
        </Button>
      </form>
    </AuthCard>
  )
}
