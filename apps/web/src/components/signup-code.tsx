"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AFTER_SIGN_IN, CODE_LENGTH, safeNext } from "@pbgo/accounts"
import { resendSignupCode, sendEmailCode, verifyEmailCode, verifySignupCode } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { DialogDescription, DialogTitle } from "@pbgo/ui/platform/dialog"
import { InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS } from "@pbgo/ui/platform/input-otp"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { useAuthTexts, useHrefIn, useSiteLocale } from "@/lib/i18n/site-locale"
import { claimNewsletterAtSignup } from "@/lib/newsletter"

const HELP = "signup-code-help"

/**
 * The second step of the sign-up: the code of the e-mail. The visitor types its six digits (or the phone fills them in), and the sixth goes to Supabase Auth by itself; the button is for whoever prefers to press it. A code that works
 * confirms the address and signs the visitor in, and a whole page load takes them on to `next` (the cookies hold the session, so the proxy and the server see it). A code that does not is cleared, and the field is ready again. The
 * Its title is the page's, or the window's when the sign-up is one (`inWindow`: the offer of an account at a table, `useAccountAsk`). The
 * With `onSignedIn` the code is the one of `useEmailWayIn`, which signs in a member and a newcomer alike: what comes after it is the caller's, told whether the account is new, and the page does not leave. The
 * visitor can ask for another code once the minute is over (`waiting` counts it, and the card starts it each time an e-mail goes out), or go back and correct the address. The address is on the screen, so it is masked in recordings.
 */
export function SignupCode({ email, next, newsletter = false, waiting, inWindow = false, onSignedIn, onSent, onBack }: { email: string; next: string; newsletter?: boolean; waiting: number; inWindow?: boolean; onSignedIn?: (newAccount: boolean) => Promise<void>; onSent: () => void; onBack: () => void }) {
  const words = useAuthTexts()
  const locale = useSiteLocale()
  const t = words.code
  const hrefIn = useHrefIn()
  const [code, setCode] = useState("")
  const [wrong, setWrong] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState<"code" | "resend" | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const Title = inWindow ? DialogTitle : "h1"
  const Help = inWindow ? DialogDescription : "p"

  // The field has the focus when the step opens and each time what was on its way is over: a wrong code, a new one asked for
  useEffect(() => {
    if (pending === null) input.current?.focus()
  }, [pending])

  async function verify(value: string) {
    if (pending !== null || value.length < CODE_LENGTH) return
    setPending("code")
    setError(null)
    setNotice(null)
    const refuse = (problem: string) => {
      setPending(null)
      setError(problem)
      setWrong(true)
      setCode("")
    }
    if (onSignedIn) {
      const outcome = await verifyEmailCode(email, value)
      if (outcome.status !== "signed-in") return refuse(outcome.status === "closed" ? words.signIn.closed : outcome.message)
      trackClient("signed_in", { method: "email_code", new_account: outcome.newAccount }, { instant: true })
      return onSignedIn(outcome.newAccount)
    }
    const problem = await verifySignupCode(email, value)
    if (problem) return refuse(problem)
    // A code that works confirms an address that signed up: the account is new, and the page leaves at once
    trackClient("signed_in", { method: "email_code", new_account: true }, { instant: true })
    // The box of the newsletter, ticked on the form: the server claims it from the account, now that the address is confirmed. It never holds the visitor back
    if (newsletter) await claimNewsletterAtSignup()
    window.location.assign(safeNext(next))
  }

  async function resend() {
    setPending("resend")
    setError(null)
    setNotice(null)
    setWrong(false)
    const outcome = onSignedIn ? await sendEmailCode(email, next, locale) : await resendSignupCode(email, next)
    setPending(null)
    if (outcome.status === "sent") {
      trackClient("signup_code_sent", { resent: true })
      setNotice(t.resent)
      onSent()
      return
    }
    setError(outcome.message)
    // Told to wait: the minute starts again, there is no use asking before it is over
    if (outcome.status === "wait") onSent()
  }

  return (
    <>
      <div className="flex flex-col gap-2 text-center">
        <Title id={inWindow ? undefined : "signup-title"} className={inWindow ? "font-heading text-3xl" : "font-heading text-3xl sm:text-4xl"}>
          {t.title}
        </Title>
        <Help id={HELP} className="text-balance text-muted-foreground">
          {t.sent(CODE_LENGTH)[0]}
          <span className="ph-mask text-foreground">{email}</span>
          {t.sent(CODE_LENGTH)[1]}
        </Help>
      </div>

      {error && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {notice && (
        <Alert className="mt-6">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          verify(code)
        }}
        className="mt-8 flex flex-col gap-5"
      >
        <InputOTP
          ref={input}
          id="signup-code"
          maxLength={CODE_LENGTH}
          pattern={REGEXP_ONLY_DIGITS}
          value={code}
          onChange={(value) => {
            setCode(value)
            setWrong(false)
          }}
          onComplete={verify}
          disabled={pending === "code"}
          aria-label={t.label}
          aria-describedby={HELP}
          aria-invalid={wrong ? true : undefined}
          containerClassName="w-full"
        >
          <InputOTPGroup className="w-full">
            {Array.from({ length: CODE_LENGTH }, (_, index) => (
              <InputOTPSlot key={index} index={index} className="flex-1" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <Button type="submit" size="xl" className="w-full" disabled={code.length < CODE_LENGTH || pending !== null}>
          {pending === "code" && <Spinner data-icon="inline-start" />}
          {t.confirm}
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" disabled={pending !== null || waiting > 0} onClick={resend}>
          {pending === "resend" && <Spinner data-icon="inline-start" />}
          {waiting > 0 ? t.resendIn(waiting) : t.resend}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={pending !== null} onClick={onBack}>
          {t.other}
        </Button>
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {onSignedIn ? (
          t.spamOnly
        ) : (
          <>
            {t.spam[0]}
            <Link href={next === AFTER_SIGN_IN ? hrefIn("/login") : `${hrefIn("/login")}?next=${encodeURIComponent(next)}`} className="text-foreground underline underline-offset-4">
              {t.spam[1]}
            </Link>
            {t.spam[2]}
          </>
        )}
      </p>
    </>
  )
}
