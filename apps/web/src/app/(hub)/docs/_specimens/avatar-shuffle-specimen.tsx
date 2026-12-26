"use client"

import { useState } from "react"
import { AVATARS, avatarPath } from "@pbgo/accounts"
import { AvatarShuffle } from "@pbgo/ui/platform/avatar-shuffle"
import { AVATAR_TEXTS } from "@/lib/i18n/avatars"
import { Frame } from "./text"

const PICTURES = AVATARS.map((avatar) => ({ value: avatar, src: avatarPath(avatar), label: AVATAR_TEXTS.en[avatar] }))

/** The picture that draws another one, over the platform's characters. */
export function AvatarShuffleSpecimen() {
  const [value, setValue] = useState<string>("fox")
  return (
    <Frame className="flex flex-wrap items-center gap-3" code={`<AvatarShuffle className="size-20" options={pictures} value={value} onValueChange={setValue} label="Change picture at random" />`}>
      <AvatarShuffle className="size-20" options={PICTURES} value={value} onValueChange={setValue} label={AVATAR_TEXTS.en.shuffle} />
    </Frame>
  )
}
