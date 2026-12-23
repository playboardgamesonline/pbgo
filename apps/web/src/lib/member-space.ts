"use client"

import { useEffect, useSyncExternalStore } from "react"
import { useFeatureFlag } from "@pbgo/analytics/client"
import { useMatches } from "@/lib/use-matches"

/*
 * The member's own space on a phone (`MemberSpace`): what the parts of the hub that are apart in the tree tell each other. The bar knows the page that is under the space and holds the friends, and the space draws the button that opens them.
 */

/** The address of the member's space: a view over the page they are on, when their picture leads to it (`app/(hub)/@modal/(.)me/space`). Typed or reloaded, it leads to their profile. */
export const SPACE_PATH = "/me/space"

/** The list of the sections of the settings, the screen between the profile and a section. Typed or reloaded, it leads to the first section. */
export const SPACE_SETTINGS_PATH = `${SPACE_PATH}/settings`

/** A window under `md`, where the row of the member's picture stands in place of the closed dock. */
const UNDER_MD = "(max-width: 47.99rem)"

/** Whether the hub is the app on a phone (the flag `webAppInstall`, a window under `md`): the member's profile, settings and friends are then views that come from the right (`SideView`). */
export function useMemberPhone(): boolean {
  const flag = useFeatureFlag("webAppInstall")
  return useMatches(UNDER_MD) && flag
}

type Social = { waiting: number; open: () => void }

let social: Social | null = null
let pageUnder: string | null = null
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The friends of the bar, for the space: what waits for the member there, and what opens them. */
export const useSocialOffer = (): Social | null => useSyncExternalStore(subscribe, () => social, () => null)

/** Says it, while the bar has the friends (`SiteSocial`). */
export function useOfferSocial(waiting: number, open: () => void) {
  useEffect(() => {
    social = { waiting, open }
    listeners.forEach((listener) => listener())
    return () => {
      social = null
      listeners.forEach((listener) => listener())
    }
  }, [waiting, open])
}

/** The bar says which page is under the space, or under the window of the settings. */
export function useSayPageUnder(address: string) {
  useEffect(() => {
    pageUnder = address
  }, [address])
}

export const getPageUnder = () => pageUnder
