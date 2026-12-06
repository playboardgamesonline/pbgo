"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ACCOUNT_SETTINGS_PATH, CODE_LENGTH, PASSWORD_MIN, checkAddEmail, type AddEmailProblems } from "@pbgo/accounts"
import { signInWithPassword } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Button } from "@pbgo/ui/platform/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@pbgo/ui/platform/field"
import { Input } from "@pbgo/ui/platform/input"
import { InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS } from "@pbgo/ui/platform/input-otp"
import { PasswordInput } from "@pbgo/ui/platform/password-input"
import { toast } from "@pbgo/ui/platform/sonner"
import { SettingsDialog } from "@/components/settings-dialog"
import { leaveTo } from "@/lib/account-deletion"
import { postAddEmail } from "@/lib/add-email"

/**
 * The window that adds an e-mail address and a password to an account that has neither (one made with Steam): docs/accounts.md, "Adding an address". Two steps in one window: the address and the password twice, which sends a code
 * of six digits to the address (`POST /api/hub/account/email`, intent `send`), then the code, which writes both on the account (intent `verify`, with the fields again: the password is never kept anywhere but in this window until then).
 * Supabase Auth ends every session of the account when the password is set that way, so the window signs the member in again with the address and the password they just chose. Once it worked the page is drawn again from the server, where the account now has its address: the password row, the second step and the deletion of the account are there. The demo account is told as done and nothing changes.
 */
export function AddEmailDialog({ open, onOpenChange, demo }: { open: boolean; onOpenChange: (open: boolean) => void; demo: boolean }) {
  const router = useRouter()
  const [step, setStep] = useState<"fields" | "code">("fields")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [code, setCode] = useState("")
  const [problems, setProblems] = useState<AddEmailProblems>({})
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  // A wrong code empties the field and draws it again, so that it has the focus for the next try
  const [attempt, setAttempt] = useState(0)

  // The window is opened by the row: what it held is cleared when it closes, so that it opens empty
  function toggle(next: boolean) {
    onOpenChange(next)
    if (!next) {
      setStep("fields")
      setEmail("")
      setPassword("")
      setConfirm("")
      setCode("")
      setProblems({})
      setError(null)
    }
  }

  async function send() {
    const checked = checkAddEmail({ email, password, confirm })
    if (!checked.ok) {
      setProblems(checked.problems)
      return
    }
    setProblems({})
    setError(null)
    if (demo) {
      setStep("code")
      return
    }
    setPending(true)
    const result = await postAddEmail({ intent: "send", email: checked.email, password, confirm })
    setPending(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setCode("")
    setStep("code")
  }

  async function verify(value = code) {
    if (value.length < CODE_LENGTH || pending) return
    setError(null)
    if (demo) {
      toggle(false)
      toast.success("E-mail address added")
      return
    }
    setPending(true)
    const result = await postAddEmail({ intent: "verify", email: email.trim(), password, confirm, code: value })
    if (!result.ok) {
      setPending(false)
      setError(result.message)
      setCode("")
      setAttempt((count) => count + 1)
      if (result.code === "CODE_EXPIRED") setStep("fields")
      return
    }
    trackClient("account_changed", { change: "email" })
    // Supabase Auth ends every session of an account whose password the admin API sets, this one included: the member is signed in again here with what they just chose, and the page is drawn again from the server. Should that
    // fail, the sign-in page takes them back to their settings
    const signInFailed = await signInWithPassword(email.trim(), password)
    setPending(false)
    if (signInFailed) {
      leaveTo(`/login?next=${encodeURIComponent(ACCOUNT_SETTINGS_PATH)}`)
      return
    }
    toggle(false)
    toast.success("E-mail address added", { description: "You can now sign in with it and your password." })
    router.refresh()
  }

  if (step === "code") {
    return (
      <SettingsDialog
        open={open}
        onOpenChange={toggle}
        title="Check your e-mail"
        description={`We sent a code to ${email.trim()}. Type it here to add the address and your password.`}
        submitLabel="Add the address"
        submitDisabled={code.length < CODE_LENGTH}
        pending={pending}
        error={error}
        onSubmit={() => verify()}
      >
        <Field>
          <FieldLabel htmlFor="add-email-code">Code</FieldLabel>
          <InputOTP
            key={attempt}
            id="add-email-code"
            maxLength={CODE_LENGTH}
            pattern={REGEXP_ONLY_DIGITS}
            value={code}
            onChange={(value) => setCode(value)}
            onComplete={(value: string) => void verify(value)}
            disabled={pending}
            autoFocus
            containerClassName="w-full"
          >
            <InputOTPGroup className="w-full">
              {Array.from({ length: CODE_LENGTH }, (_, index) => (
                <InputOTPSlot key={index} index={index} className="flex-1" />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <FieldDescription>It works for 10 minutes. No e-mail? Check your spam, or go back and send a new code.</FieldDescription>
          <Button type="button" variant="link" className="justify-self-start px-0" disabled={pending} onClick={() => setStep("fields")}>
            Send a new code
          </Button>
        </Field>
      </SettingsDialog>
    )
  }

  return (
    <SettingsDialog
      open={open}
      onOpenChange={toggle}
      title="Add an e-mail address"
      description="Add an address and a password to sign in with them too, and to delete your account yourself. We send a code to the address to check it is yours."
      submitLabel="Send the code"
      pending={pending}
      error={error}
      onSubmit={send}
    >
      <Field data-invalid={problems.email ? true : undefined}>
        <FieldLabel htmlFor="add-email-field">E-mail address</FieldLabel>
        <Input
          id="add-email-field"
          className="ph-mask"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setProblems((current) => ({ ...current, email: undefined }))
          }}
          autoFocus
          disabled={pending}
          aria-invalid={problems.email ? true : undefined}
          aria-describedby={problems.email ? "add-email-field-error" : undefined}
        />
        <FieldError id="add-email-field-error">{problems.email}</FieldError>
      </Field>
      <Field data-invalid={problems.password ? true : undefined}>
        <FieldLabel htmlFor="add-email-password">Password</FieldLabel>
        <PasswordInput
          id="add-email-password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setProblems((current) => ({ ...current, password: undefined }))
          }}
          disabled={pending}
          aria-invalid={problems.password ? true : undefined}
          aria-describedby={problems.password ? "add-email-password-error" : "add-email-password-hint"}
        />
        <FieldError id="add-email-password-error">{problems.password}</FieldError>
        {!problems.password && <FieldDescription id="add-email-password-hint">At least {PASSWORD_MIN} characters.</FieldDescription>}
      </Field>
      <Field data-invalid={problems.confirm ? true : undefined}>
        <FieldLabel htmlFor="add-email-confirm">Repeat the password</FieldLabel>
        <PasswordInput
          id="add-email-confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => {
            setConfirm(event.target.value)
            setProblems((current) => ({ ...current, confirm: undefined }))
          }}
          disabled={pending}
          aria-invalid={problems.confirm ? true : undefined}
          aria-describedby={problems.confirm ? "add-email-confirm-error" : undefined}
        />
        <FieldError id="add-email-confirm-error">{problems.confirm}</FieldError>
      </Field>
    </SettingsDialog>
  )
}
