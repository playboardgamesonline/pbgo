"use client"

import { isAvatar, type AvatarId } from "@pbgo/accounts"
import { useCallback, useMemo, useSyncExternalStore } from "react"
import { useGameSlug } from "./binding-context"

/** Who a guest is at the tables of a game: the nickname they typed and the platform's character they drew as their picture (none for a nickname kept before there were any). */
export type Profile = { nickname: string; avatar?: AvatarId }

const listeners = new Set<() => void>()
/** Copy kept in memory when localStorage is unavailable (private browsing), per key. */
const memory = new Map<string, string>()

function subscribe(callback: () => void) {
  listeners.add(callback)
  window.addEventListener("storage", callback)
  return () => {
    listeners.delete(callback)
    window.removeEventListener("storage", callback)
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

function persist(key: string, value: string) {
  memory.set(key, value)
  try {
    localStorage.setItem(key, value)
  } catch {}
  listeners.forEach((l) => l())
}

/** Profile of the visitor (nickname, picture) for the game `slug`, remembered on the device: `<slug>:profile`. The hub's page of a game asks it too (a guest sits down under it), outside the game's runtime. */
export function useProfileOf(slug: string) {
  const key = `${slug}:profile`
  const getSnapshot = useCallback(() => read(key), [key])
  const raw = useSyncExternalStore<string | null | undefined>(subscribe, getSnapshot, () => undefined)

  const profile = useMemo<Profile>(() => {
    let stored: Partial<Profile> = {}
    try {
      stored = raw ? (JSON.parse(raw) as Partial<Profile>) : {}
    } catch {}
    return { nickname: stored.nickname ?? "", ...(isAvatar(stored.avatar) ? { avatar: stored.avatar } : {}) }
  }, [raw])

  const setProfile = useCallback((patch: Partial<Profile>) => persist(key, JSON.stringify({ ...profile, ...patch })), [key, profile])

  return { profile, setProfile, ready: raw !== undefined, valid: profile.nickname.trim().length > 0 }
}

/** Profile of the visitor in the game shown (`useProfileOf` of its slug). */
export const useProfile = () => useProfileOf(useGameSlug())
