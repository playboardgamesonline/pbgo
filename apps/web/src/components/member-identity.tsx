"use client"

import { useIdentifyMember } from "@pbgo/analytics/client"
import { useAccount } from "@pbgo/accounts/client"
import { isDemoAccount } from "@pbgo/accounts/demo"

/**
 * Ties the analytics of a signed-in member who accepted the banner to their account (`useIdentifyMember`), on every page of the hub (the layout mounts it once): a feature flag that targets an account
 * (`member_id`) then answers as soon as they are signed in, not only once they sat at a table. It draws nothing; the demo account of development is nobody. A visitor who refused or did not answer stays
 * anonymous (`driver.ts`).
 */
export function MemberIdentity() {
  const state = useAccount()
  useIdentifyMember(state.status === "signed-in" && !isDemoAccount(state.account) ? state.account.id : null)
  return null
}
