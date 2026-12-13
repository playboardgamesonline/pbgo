"use client"

import { useEffect, useState } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@pbgo/ui/platform/dialog"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { adminRequest } from "../../lib/admin-api"
import { GAMEMASTER_PATH } from "../../lib/admin-nav"

type Counts = { waiting: number; sent: number }
type Report = Counts & { skipped: number; failed: number }

const people = (count: number) => `${count} member${count === 1 ? "" : "s"}`

/**
 * The e-mail of the launch, on the Launch page of a game in the gamemaster: how many members asked to be told when the game goes live ("Notify me when it's live") and wait, how many were sent it, and, once the game is live, a button that
 * sends it to the ones who wait, after a window that asks to confirm (`POST /gamemaster/api/<slug>/launch-mail`). Each member gets it once; a second press only writes to those who asked since. Nothing sends it by itself.
 */
export function LaunchMailCard({ slug, live }: { slug: string; live: boolean }) {
  const route = `${GAMEMASTER_PATH}/api/${slug}/launch-mail`
  const [counts, setCounts] = useState<Counts | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    adminRequest<Counts>(route).then(setCounts, (failure: Error) => setError(failure.message))
  }, [route])

  async function send() {
    setSending(true)
    setError(null)
    try {
      const answer = await adminRequest<Report>(route, { method: "POST", body: JSON.stringify({ confirm: true }) })
      setReport(answer)
      setCounts({ waiting: answer.waiting, sent: answer.sent })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong.")
    } finally {
      setSending(false)
      setAsking(false)
    }
  }

  const waiting = counts?.waiting ?? 0
  return (
    <Card>
      <CardHeader>
        <CardTitle>Launch e-mail</CardTitle>
        <CardDescription>Members who pressed “Notify me when it&apos;s live” on this game&apos;s page get one e-mail when you send it.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 text-sm">
        {counts === null && !error ? (
          <Spinner />
        ) : (
          counts && (
            <>
              <p>{people(counts.waiting)} waiting</p>
              <p className="text-muted-foreground">{people(counts.sent)} already sent</p>
            </>
          )
        )}
        {report && (
          <p className="text-muted-foreground">
            Last send: {report.sent} sent, {report.skipped} skipped (closed account or no address), {report.failed} failed{report.failed > 0 ? " (press again to retry them)" : ""}.
          </p>
        )}
        <p className="text-muted-foreground">Guests who left their address are in Loops, not here: send them a campaign to the list Game launches, for the contacts whose launchAlerts holds this game.</p>
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </CardContent>
      <CardFooter>
        <Button disabled={!live || waiting === 0 || sending} onClick={() => setAsking(true)}>
          {live ? `Send to ${people(waiting)}` : "Sent once the game is live"}
        </Button>
      </CardFooter>
      <Dialog open={asking} onOpenChange={(open) => !sending && setAsking(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send the launch e-mail?</DialogTitle>
            <DialogDescription>It goes now to {people(waiting)}, once each. It cannot be taken back.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={sending} onClick={() => setAsking(false)}>
              Cancel
            </Button>
            <Button disabled={sending} onClick={() => void send()}>
              {sending && <Spinner data-icon="inline-start" />}
              Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
