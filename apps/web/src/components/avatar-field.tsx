"use client"

import { AVATARS, avatarPath, initialsOf, isAvatar, type AvatarId } from "@pbgo/accounts"
import { AvatarShuffle } from "@pbgo/ui/platform/avatar-shuffle"
import { cn } from "@pbgo/ui/utils"
import { AVATAR_TEXTS } from "@/lib/i18n/avatars"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/** The value of the provider's picture among the characters. */
const OWN = "own"

/** A member's picture and the button that draws another one, at random among the platform's characters and the one their provider gives, when it gives one. `value` is the character, or null for the provider's; `name` is whose first letters show when there is no picture. `className` gives another size. */
export function AvatarField({ value, own, name, onChange, disabled, className }: { value: AvatarId | null; own: string | null; name: string; onChange: (value: AvatarId | null) => void; disabled?: boolean; className?: string }) {
  const words = AVATAR_TEXTS[useSiteLocale()]
  const options = [...(own ? [{ value: OWN, src: own, label: words.own }] : []), ...AVATARS.map((avatar) => ({ value: avatar, src: avatarPath(avatar), label: words[avatar] }))]
  return (
    <AvatarShuffle options={options} value={value ?? (own ? OWN : null)} onValueChange={(next) => onChange(isAvatar(next) ? next : null)} label={words.shuffle} disabled={disabled} className={cn("ph-mask size-20", className)}>
      {initialsOf(name)}
    </AvatarShuffle>
  )
}
