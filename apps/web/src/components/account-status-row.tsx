"use client"

import { Badge } from "@pbgo/ui/platform/badge"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { ACCOUNT_SETTINGS_TEXTS } from "@/lib/i18n/account-settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/**
 * The Account standing row of the settings, the first of the Account status group: where the warnings and the limits on an account are told, when there is one. No account can be warned or limited yet, so every account is in good standing; the
 * day one can, this is the row that says it, and the group is where more rows (the age group, the details of a warning) go (`docs/accounts.md`).
 */
export function AccountStatusRow() {
  const a = ACCOUNT_SETTINGS_TEXTS[useSiteLocale()]
  return (
    <Item>
      <ItemContent>
        <ItemTitle>{a.status.title}</ItemTitle>
        <ItemDescription>{a.status.help}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Badge variant="success">{a.status.good}</Badge>
      </ItemActions>
    </Item>
  )
}
