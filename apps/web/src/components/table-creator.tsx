"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { AnyProvider } from "@pbgo/accounts"
import { trackClient } from "@pbgo/analytics/client"
import { createApi } from "@pbgo/core/lib/api"
import { engineOptionsOf } from "@pbgo/core/lib/table-options"
import { creationSettings, OPEN_TO_ANYONE, type AccessChoice } from "@pbgo/core/lib/table-settings"
import { Button } from "@pbgo/ui/platform/button"
import { CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@pbgo/ui/platform/card"
import { LobbyAccess, type LanguageOption } from "@pbgo/ui/platform/lobby-access"
import { LobbyPanel } from "@pbgo/ui/platform/lobby-panel"
import { LobbyPlayers } from "@pbgo/ui/platform/lobby-players"
import { LobbySettings, type ExpansionOption, type HelperOption, type LobbySettingsValue, type ModeOption } from "@pbgo/ui/platform/lobby-settings"
import { defaultSeats } from "@pbgo/ui/tables"
import { showLobby } from "@/lib/create-table"
import { dropQueue } from "@/lib/matchmaking"
import { ageRefusalOf } from "@/lib/expansion-locks"
import { takeDraft, type TableDraft } from "@/lib/table-ask"
import { useAgeGate } from "./age-gate"
import { ComingSoonAsk } from "./coming-soon-ask"
import { useAccountAsk } from "./create-account-dialog"
import { useSitDown } from "./sit-down"
import { useGamePageTexts } from "@/lib/i18n/site-locale"

// The space to open a table, in the panel beside the open tables, for a visitor who sits at none (PLT-106). The number of players, who may join and the settings of the game are drawn as the lobby that follows has them (`LobbyPlayers`, `LobbyAccess`, `LobbySettings`), and
// the one button opens the table: the game's own route creates it (`POST /api/<slug>/games`, which sits the visitor down as their account, or under the nickname a guest is asked for first) with what the host chose of who may join, the speed and the number of
// players (PLT-21, `creationSettings`), once a guest was offered an account (`useAccountAsk`), the settings that the game's engine keeps are sent right after it (the options route, `engineOptionsOf`), then the page asks again where the visitor sits and the panel becomes their lobby. A game that is not live has the same space, as it is for the others, and a button that asks for it and says "Coming soon" under its label (`ComingSoonAsk`: a member asks to be e-mailed when it is live, a guest says they want it).

const TITLE = "text-3xl md:text-4xl"

export function TableCreator({
  slug,
  live,
  range,
  expansions,
  helpers,
  modes = [],
  languages,
  signedIn,
  providers = null,
  flat = false,
  sheet = false,
  bare = false,
  className,
}: {
  slug: string
  live: boolean
  /** How many players a lobby may be set for: from the game's least to its most. */
  range: { min: number; max: number }
  expansions: readonly ExpansionOption[]
  helpers: readonly HelperOption[]
  /** The modes of the game, rules a table is played with or without: kept with the expansions as the engine's options. */
  modes?: readonly ModeOption[]
  languages: readonly LanguageOption[]
  /** Whether the visitor is signed in: the server sits them down as their account, and no nickname is asked. */
  signedIn: boolean
  /** What the sign-in offers, for the window that offers an account to a guest who opens a table (`useAccountAsk`). None: there are no accounts here, and nobody is asked. */
  providers?: readonly AnyProvider[] | null
  /** The panel stands inside the container of the open tables and draws no surface of its own (`LobbyPanel`). */
  flat?: boolean
  /** The space is alone in a sheet, on a phone (`CreateSheet`), which leaves once the table is open (`LeaveCreate`): the button that opens it, a big one, stays at the foot of the sheet. */
  sheet?: boolean
  /** The settings and the button alone, under a title that is the page's (`PlaySheet`): who may join is beside the number of players. */
  bare?: boolean
  className?: string
}) {
  const router = useRouter()
  const { ask, dialog: accountDialog } = useAccountAsk(slug, signedIn, providers)
  const { guard, demand, fail, dialog: ageDialog } = useAgeGate()
  const [settings, setSettings] = useState<LobbySettingsValue | null>(null)
  const t = useGamePageTexts()
  const { sitDown, dialog } = useSitDown(slug, signedIn, t.openTable)
  // Who may join and how many players, as the panel shows them: they go with the table when it is opened
  const [access, setAccess] = useState<AccessChoice>(OPEN_TO_ANYONE)
  const [seats, setSeats] = useState<number | null>(null)
  const [opening, setOpening] = useState(false)

  async function open({ access, seats, settings }: TableDraft, introduce = false) {
    const who = await sitDown(introduce)
    if (!who) return
    setOpening(true)
    try {
      const api = createApi(slug)
      // A game for adults asks for the date of birth when it is missing (PLT-125): the visitor gives it, and the call goes on
      const table = await guard(() => api.create(who, creationSettings(access, settings?.pace ?? "normal", seats, range)))
      // One table at a time: the search they had is over, and the server has left its tables
      dropQueue()
      // What the lobby was set to before it existed: the engine keeps its own options (sent right after the table exists); who may join, the speed and the seats went with the table
      const options = settings ? engineOptionsOf(settings, { expansions: [...expansions.map(({ id }) => id), ...modes.map(({ id }) => id)], helpers: helpers.map(({ id }) => id) }, Object.keys(table.options)) : {}
      if (Object.keys(options).length > 0) await guard(() => api.options(table.code, options)).catch(fail)
      router.refresh()
    } catch (error) {
      fail(error)
      setOpening(false)
    }
  }

  async function press() {
    const draft = { slug, access, seats, settings }
    const answer = await ask(draft)
    if (answer) await open(draft, answer === "guest")
  }

  // The visitor left to make their account or to sign in, and is back: the table they were opening opens as they had set it
  useEffect(() => {
    if (!signedIn || !live) return
    const draft = takeDraft(slug)
    if (!draft) return
    trackClient("table_account_asked", { game: slug, action: "create", step: "returned" })
    // The page is drawn from its top: the space where the lobby comes is brought into view. In a sheet, the sheet leads there
    if (!sheet) showLobby()
    // Once the page is drawn, and once: what `open` reads is the draft
    queueMicrotask(() => void open(draft))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a draft is taken once, and running this again for a new `open` would do nothing
  }, [])

  const who = <LobbyAccess languages={languages} onChange={setAccess} />
  const label = (
    <>
      {t.openTable}
      <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
    </>
  )
  return (
    <LobbyPanel flat={flat} className={className}>
      {!bare && (
        <CardHeader>
          <CardTitle className={TITLE}>{t.createTitle}</CardTitle>
          <CardDescription className="text-base">{t.createDescription}</CardDescription>
          <CardAction>{who}</CardAction>
        </CardHeader>
      )}
      <CardContent className="flex flex-col">
        <div className={bare ? "flex flex-col gap-6" : "flex flex-col gap-6 border-t pt-6"}>
          <LobbyPlayers range={range} defaultCount={defaultSeats(range.min, range.max)} onCountChange={setSeats} actions={bare ? who : undefined} />
          <LobbySettings expansions={expansions} helpers={helpers} modes={modes} pace="normal" editable onChange={setSettings} onLockedPick={(_id, locked) => void demand(ageRefusalOf(locked.kind))} />
        </div>
      </CardContent>
      <CardFooter className={sheet ? "sticky bottom-0 z-10 bg-linear-to-t from-background from-60% to-transparent pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]" : undefined}>
        {live ? (
          <Button size={sheet ? "2xl" : "xl"} className="w-full" disabled={opening} onClick={press}>
            {label}
          </Button>
        ) : (
          <ComingSoonAsk slug={slug} signedIn={signedIn} />
        )}
      </CardFooter>
      {accountDialog}
      {dialog}
      {ageDialog}
    </LobbyPanel>
  )
}
