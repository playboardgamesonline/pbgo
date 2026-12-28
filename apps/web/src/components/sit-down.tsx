"use client"

import { useCallback, useState, type FormEvent } from "react"
import { AVATARS, type AvatarId } from "@pbgo/accounts"
import { useProfileOf, type Profile } from "@pbgo/core/lib/profile"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Field, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { useGamePageTexts } from "@/lib/i18n/site-locale"
import type { GuestSeat } from "@/lib/matchmaking"
import { AvatarField } from "./avatar-field"

// What it takes to sit down at a table of a game from the hub's page (PLT-106). A visitor who is signed in sits down as their account: the server takes its name and its picture, and the page tells it nothing. A guest sits down under a
// nickname, with no tag (a `#` is not even typed: only a member has one), and one of the platform's characters, drawn at random, which a button draws again. They are asked once and the device remembers both for the game (`<slug>:profile`, the key the game's own screens used, so a
// player keeps the nickname they had). `sitDown` answers who sits down, or null when the guest gave up.

const anyAvatar = (): AvatarId => AVATARS[Math.floor(Math.random() * AVATARS.length)]!

/** Mounted when it opens, so that each opening starts from what the device remembers, or from a new draw. */
function GuestForm({ kept, submitLabel, onSubmit }: { kept: Profile; submitLabel: string; onSubmit: (guest: Profile) => void }) {
  const [nickname, setNickname] = useState(kept.nickname)
  const [avatar, setAvatar] = useState<AvatarId>(() => kept.avatar ?? anyAvatar())
  const t = useGamePageTexts()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (nickname.trim()) onSubmit({ nickname: nickname.trim(), avatar })
  }
  return (
    // Black all over, whatever the page, as the window that offers an account just before (`AccountOffer`)
    <DialogContent className="platform bg-background [--tint:0]">
      <form onSubmit={submit} className="grid gap-6">
        <AvatarField value={avatar} own={null} name={nickname} onChange={(next) => next && setAvatar(next)} className="mx-auto mt-4 size-28" />
        <DialogHeader className="text-center">
          <DialogTitle className="font-heading text-3xl text-balance">{t.sitTitle}</DialogTitle>
          <DialogDescription className="text-balance">{t.sitDescription}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="sit-down-nickname" className="sr-only">
            {t.username}
          </FieldLabel>
          <Input id="sit-down-nickname" value={nickname} onChange={(event) => setNickname(event.target.value.replace(/#/g, ""))} placeholder={t.username} maxLength={20} autoComplete="nickname" autoFocus className="h-12 text-center text-base md:text-base" />
        </Field>
        <Button type="submit" size="xl" className="w-full" disabled={!nickname.trim()}>
          {submitLabel}
        </Button>
      </form>
    </DialogContent>
  )
}

/** `sitDown()` for the button that opens, joins or sits a visitor at a table of `slug`, and the `dialog` to render beside it (the guest's nickname and picture). `sitDown(true)` shows a guest what the device remembers of them, to change it: they have just chosen to go on as a guest. `submitLabel` is what the button of that window does ("Join the table"), "Continue" when it is not said. */
export function useSitDown(slug: string, signedIn: boolean, submitLabel?: string) {
  const t = useGamePageTexts()
  const { profile, setProfile } = useProfileOf(slug)
  const [asking, setAsking] = useState<((guest: Profile | null) => void) | null>(null)

  const sitDown = useCallback(
    (introduce = false): Promise<GuestSeat | null> => {
      if (signedIn) return Promise.resolve({})
      if (profile.nickname.trim() && !introduce) return Promise.resolve({ ...profile, nickname: profile.nickname.trim() })
      return new Promise((resolve) => setAsking(() => resolve))
    },
    [signedIn, profile],
  )

  const answer = (guest: Profile | null) => {
    if (guest) setProfile(guest)
    asking?.(guest)
    setAsking(null)
  }
  const dialog = (
    <Dialog open={asking !== null} onOpenChange={(open) => !open && answer(null)}>
      {asking && <GuestForm kept={profile} submitLabel={submitLabel ?? t.continue} onSubmit={answer} />}
    </Dialog>
  )
  return { sitDown, dialog }
}
