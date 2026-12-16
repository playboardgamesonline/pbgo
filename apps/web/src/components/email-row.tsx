"use client"

import { useState } from "react"
import { checkEmailChange } from "@pbgo/accounts"
import { changeEmail } from "@pbgo/accounts/client"
import { Button } from "@pbgo/ui/platform/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { toast } from "@pbgo/ui/platform/sonner"
import { AddEmailDialog } from "@/components/add-email-dialog"
import { SettingsDialog } from "@/components/settings-dialog"
import { changing, failureOf } from "@/lib/settings-change"
import { ACCOUNT_SETTINGS_TEXTS } from "@/lib/i18n/account-settings"
import { useSiteLocale } from "@/lib/i18n/site-locale"

/**
 * The E-mail row of the settings: the address of the account and a button that opens the window to change it. The new address does not replace the old one until the link that Supabase Auth sends there is opened (and, when the project asks both
 * addresses to confirm, the one it sends to the current address too), so the window ends with "check your e-mail" and the row keeps the address it has. The link leads back to the account's settings. A member who signed in with
 * Steam has no address (the stand-in one is never shown), so the project cannot ask to confirm a change from it: the button adds one instead, with a password, through our own route and a code sent to the new address
 * (`AddEmailDialog`, docs/accounts.md, "Adding an address").
 */
export function EmailRow({ email, demo }: { email: string | null; demo: boolean }) {
  const a = ACCOUNT_SETTINGS_TEXTS[useSiteLocale()]
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState("")
  const [problem, setProblem] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [adding, setAdding] = useState(false)

  function toggle(next: boolean) {
    setOpen(next)
    if (next) {
      setValue("")
      setProblem(null)
      setError(null)
    }
  }

  async function submit() {
    const checked = checkEmailChange(email, value)
    if (!checked.ok) {
      setProblem(checked.problem)
      return
    }
    setProblem(null)
    setError(null)
    setPending(true)
    const outcome = await changing(demo, () => changeEmail(checked.email), { account: "email" })
    setPending(false)
    const failure = failureOf(outcome)
    if (failure) {
      setError(failure)
      return
    }
    setOpen(false)
    toast.success(a.email.checkTitle, { description: a.email.sent(checked.email) })
  }

  return (
    <>
      <Item>
        <ItemContent>
          <ItemTitle>{a.email.title}</ItemTitle>
          <ItemDescription className="ph-mask">{email ?? a.email.none}</ItemDescription>
        </ItemContent>
        <ItemActions>
          {email === null ? (
            <Button variant="outline" onClick={() => setAdding(true)}>
              {a.email.add}
            </Button>
          ) : (
            <Button variant="outline" onClick={() => toggle(true)}>
              {a.email.change}
            </Button>
          )}
        </ItemActions>
      </Item>
      {email === null && <AddEmailDialog open={adding} onOpenChange={setAdding} demo={demo} />}
      <SettingsDialog
        open={open}
        onOpenChange={toggle}
        title={a.email.changeTitle}
        description={a.email.changeHelp}
        submitLabel={a.email.sendLink}
        pending={pending}
        error={error}
        onSubmit={submit}
      >
        <Field data-invalid={problem ? true : undefined}>
          <FieldLabel htmlFor="email-field">{a.email.newLabel}</FieldLabel>
          <Input
            id="email-field"
            className="ph-mask"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              setProblem(null)
            }}
            autoFocus
            disabled={pending}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? "email-field-error" : undefined}
          />
          <FieldError id="email-field-error">{problem}</FieldError>
          {email && <FieldDescription>{a.email.current(email)}</FieldDescription>}
        </Field>
      </SettingsDialog>
    </>
  )
}
