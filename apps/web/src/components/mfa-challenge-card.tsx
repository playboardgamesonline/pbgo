"use client"

import { useEffect, useRef, useState } from "react"
import { TOTP_LENGTH, isTotpCode, safeNext } from "@pbgo/accounts"
import { verifySecondStep } from "@pbgo/accounts/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Button } from "@pbgo/ui/platform/button"
import { InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS } from "@pbgo/ui/platform/input-otp"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { AuthCard } from "@/components/auth-card"
import { useAuthTexts, useHrefIn } from "@/lib/i18n/site-locale"
import { CONTACT, SITE_NAME } from "@/site"

/**
 * The second step of the sign-in (PLT-129), drawn by `/login` for a visitor who has signed in with a first factor (a password, Google, Discord, Steam, a link) and whose account asks for a second: the six digits of their authenticator app.
 * The sixth goes to Supabase Auth by itself, the button is for whoever prefers to press it. A code that works makes the session one that has passed both, and a whole page load takes the visitor on to `next` (the cookies hold the session,
 * so the proxy and the server see it). A code that does not is cleared and the field is ready again. Whoever has lost their device is told how to get in (the contact address: the owner checks the message comes from the address of the
 * account and turns the second step off), and can sign out, which is a form that posts to `/logout`: the session of the first factor lives on until it is ended, and nothing but a click may end it. When that session is gone (it was ended from
 * another device, or another device passed its second step, which ends the sessions that have not), a try says so and the card offers to sign in again, since another try could not work.
 */
export function MfaChallengeCard({ next }: { next: string }) {
  const words = useAuthTexts()
  const t = words.mfa
  const hrefIn = useHrefIn()
  const [code, setCode] = useState("")
  const [wrong, setWrong] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [lost, setLost] = useState(false)
  // The session that holds the first factor is gone (it was ended from another device, or another device passed its second step, which ends the sessions that have not): only signing in again helps
  const [ended, setEnded] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  // The field has the focus when the card opens and each time what was on its way is over: a wrong code
  useEffect(() => {
    if (!pending) input.current?.focus()
  }, [pending])

  async function verify(value: string) {
    if (pending || !isTotpCode(value)) return
    setPending(true)
    setError(null)
    const outcome = await verifySecondStep(value)
    if (outcome.status === "done") {
      window.location.assign(safeNext(next))
      return
    }
    setPending(false)
    setError(outcome.message)
    if (outcome.status === "session-ended") {
      setEnded(true)
      return
    }
    setWrong(true)
    setCode("")
  }

  return (
    <AuthCard aria-labelledby="mfa-title">
      <div className="flex flex-col gap-2 text-center">
        <h1 id="mfa-title" className="font-heading text-3xl sm:text-4xl">
          {t.title}
        </h1>
        {!ended && (
          <p id="mfa-help" className="text-balance text-muted-foreground">
            {t.help(TOTP_LENGTH, SITE_NAME)}
          </p>
        )}
      </div>

      {error && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {ended ? (
        <Button asChild size="xl" className="mt-8 w-full">
          <a href={`${hrefIn("/login")}?next=${encodeURIComponent(safeNext(next))}`}>{words.login.name}</a>
        </Button>
      ) : (
        <>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              verify(code)
            }}
            className="mt-8 flex flex-col gap-5"
          >
            <InputOTP
              ref={input}
              id="mfa-code"
              maxLength={TOTP_LENGTH}
              pattern={REGEXP_ONLY_DIGITS}
              value={code}
              onChange={(value) => {
                setCode(value)
                setWrong(false)
              }}
              onComplete={verify}
              disabled={pending}
              aria-label={t.label}
              aria-describedby="mfa-help"
              aria-invalid={wrong ? true : undefined}
              containerClassName="w-full"
            >
              <InputOTPGroup className="w-full">
                {Array.from({ length: TOTP_LENGTH }, (_, index) => (
                  <InputOTPSlot key={index} index={index} className="flex-1" />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <Button type="submit" size="xl" className="w-full" disabled={!isTotpCode(code) || pending}>
              {pending && <Spinner data-icon="inline-start" />}
              {t.confirm}
            </Button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="sm" aria-expanded={lost} aria-controls="mfa-lost" onClick={() => setLost((current) => !current)}>
              {t.lost}
            </Button>
            <form action="/logout" method="post">
              <Button type="submit" variant="ghost" size="sm">
                {t.signOut}
              </Button>
            </form>
          </div>
          {lost && (
            <p id="mfa-lost" className="mt-4 text-center text-sm text-muted-foreground">
              {t.lostHelp[0]}
              <a className="text-foreground underline underline-offset-4" href={`mailto:${CONTACT}?subject=${encodeURIComponent(t.mailSubject)}`}>
                {CONTACT}
              </a>
              {t.lostHelp[1]}
            </p>
          )}
        </>
      )}
    </AuthCard>
  )
}
