"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Alert02Icon, ArrowRight01Icon, Loading03Icon, PlayIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useFeatureFlag } from "@pbgo/analytics/client"
import type { AgeRefusal } from "@pbgo/accounts"
import { createApi } from "@pbgo/core/lib/api"
import { startableWith, type PartyTable } from "@pbgo/core/lib/party"
import { gameRefusal, searchBlock, tableBlock, type PlayGroup, type SearchBlock, type TableBlock } from "@pbgo/core/lib/play-eligibility"
import { SEARCH_MAX_GAMES } from "@pbgo/core/lib/quick-play"
import { engineOptionsOf } from "@pbgo/core/lib/table-options"
import { creationSettings, PRIVATE_TABLE } from "@pbgo/core/lib/table-settings"
import type { Friend } from "@pbgo/ui/friends"
import { orderedMembers, youLead, type GroupMember } from "@pbgo/ui/groups"
import { Button } from "@pbgo/ui/platform/button"
import { Card } from "@pbgo/ui/platform/card"
import type { ComboboxOption } from "@pbgo/ui/platform/combobox"
import { DropdownMenuItem, DropdownMenuSeparator } from "@pbgo/ui/platform/dropdown-menu"
import { GameSelect } from "@pbgo/ui/platform/game-select"
import { FriendPicker } from "@pbgo/ui/platform/invite-friend"
import { LobbyPlayerCount, LobbySettings, type ExpansionOption } from "@pbgo/ui/platform/lobby-settings"
import { ModeSwitch, type ModeOption } from "@pbgo/ui/platform/mode-switch"
import { AddGameTile, PickedGame } from "@pbgo/ui/platform/picked-game"
import { PlayerSlots, type SlotPlayer } from "@pbgo/ui/platform/player-slots"
import { PartyWait, QueueButton, QueueInviteHint } from "@pbgo/ui/platform/queue"
import { gameSlotsFor, PLAY_ZONE_MODES, placesFor, searchModeOf, type PlayZoneMode } from "@pbgo/ui/play-zone"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { listOf, type UiWords } from "@pbgo/ui/words"
import type { QueueCriteria } from "@pbgo/ui/queue"
import { rankLabel, type Rank } from "@pbgo/ui/ranks"
import type { Pace } from "@pbgo/ui/tables"
import { cn } from "@pbgo/ui/utils"
import type { HubFigures } from "@pbgo/core/lib/hub-figures"
import { OnlineCount } from "@/components/live-stats"
import { ageRefusalOf } from "@/lib/expansion-locks"
import { leaveQueue, startSearch, useQueue, useQueueSeconds } from "@/lib/matchmaking"
import { searchHelp } from "@/lib/search-help"
import { cancelParty, readParty, setParty, startParty, usePartyTable } from "@/lib/party"
import { enterBoard } from "@/lib/table-door"
import { useCopied } from "@/lib/use-copied"
import { useSocial } from "@/lib/use-social"
import { useAgeGate } from "./age-gate"
import { useGroupActions } from "./group-actions"
import type { HomeTexts } from "@/lib/i18n/home"
import { useHomeTexts } from "@/lib/i18n/site-locale"

/** A game that the play zone can look for a table of, or open one of: the picture its tile draws (`gamePicture`), the member's rank in it (none for a game they have not rated), what it asks of them for their age (PLT-125), how many may play and its expansions. */
export type PlayGame = {
  slug: string
  name: string
  picture?: string
  logo?: string
  rank?: Rank | null
  refusal?: AgeRefusal | null
  range: { min: number; max: number }
  expansions: readonly ExpansionOption[]
}

/** What the member sets for one game, in a search or at the table they open: how fast it is played, the expansions it is played with and, for a search, the most players at a table (none set is the game's most: any size). The usual is the usual speed, no expansion and no limit. */
type GameConfig = { pace: Pace; expansions: readonly string[]; maxPlayers?: number }
const USUAL: GameConfig = { pace: "normal", expansions: [] }

/** The kinds of play of the switch, in the page's words: Normal and Ranked are the search's, Custom a table of one's own. */
const modesOf = (words: UiWords): readonly ModeOption<PlayZoneMode>[] =>
  PLAY_ZONE_MODES.map((value) => ({ value, label: value === "custom" ? words.play.custom : words.modes[value] }))

/** What stops the group from searching (`searchBlock`) in the page's words. */
function searchBlockText(block: SearchBlock, t: HomeTexts, words: UiWords): string {
  if (block.code === "NOT_LEADER") return t.blocks.searchNotLeader
  if (block.code === "MEMBER_IN_GAME") return t.blocks.inGame(listOf(block.names, words), block.names.length)
  return t.blocks.groupSearch
}

/** What stops the group from starting a game of its own (`tableBlock`) in the page's words. */
function tableBlockText(block: TableBlock, t: HomeTexts, words: UiWords): string {
  switch (block.code) {
    case "NOT_LEADER":
      return t.blocks.tableNotLeader
    case "GROUP_TOO_SMALL":
      return t.blocks.tooSmall(block.min, block.min - block.players)
    case "MEMBER_IN_GAME":
      return t.blocks.inGame(listOf(block.names, words), block.names.length)
    case "MEMBER_OFFLINE":
      return t.blocks.offline(listOf(block.names, words), block.names.length)
  }
}

/** The friends the panel of a free place lists before the search: the connected ones first, then the others, never more than this. */
const FRIENDS_LISTED = 8

/**
 * The slots of the games are the cells of one grid, aligned to the left: five columns, the most slots a search has, so that four slots and five are one row, or three columns in a card too narrow for five (`@xl`, the room of their section), so that a game has the same size whatever the number of games and the kind of play, and as large as its column allows up to a most (`max-w`).
 * A slot is as tall as its picture (4:3), its name and the rank under it that Ranked draws, which it keeps the room of in Normal too, so that the zone under the games never moves from one kind to the other.
 * The most is also what the height of the window leaves to a picture, so that the whole card, its button included, fits a laptop's screen: the rest of the page takes 46rem of the height (the navbar, the margins, the switch, the
 * headings, the names, the players and the button), 43rem on a window shorter than 56rem, where the gaps between the parts are tighter, and five pictures of 4:3 with their four gaps are 20/3 of a picture's height plus 3rem
 * wide. Never under 32rem (a window too short for that scrolls, the button staying in view), never over 72rem. The window's height alone: the cookie banner floats over the page and changes nothing of it.
 */
/** The big button on a phone (the owner's mock-up of 20 Dec 2026): a compact pill at the right of the line of the players online, not the desktop's wide one. */
/** How many slots of games a phone draws: two rows of three */
const PHONE_GAME_SLOTS = 6

const PHONE_BUTTON = "max-md:h-13 max-md:w-auto max-md:min-w-36 max-md:px-7 max-md:text-lg max-md:has-data-[icon=inline-start]:pl-6"

const SLOTS = "grid grid-cols-3 gap-x-3 gap-y-4 @xl:grid-cols-5 max-w-[clamp(32rem,calc((100svh-46rem)*20/3+3rem),72rem)] [@media(max-height:56rem)]:max-w-[clamp(32rem,calc((100svh-43rem)*20/3+3rem),72rem)]"

/** What the button of Custom becomes while the leader waits for their group at the table they opened: who is awaited, with the cross that gives it up, and, once the wait has lasted and enough of the group is seated, the button that starts with the people who came. */
function PartyWaiting({ table, least, busy, onCancel, onStart }: { table: PartyTable; least: number; busy: boolean; onCancel: () => void; onStart: () => void }) {
  const t = useHomeTexts()
  const words = useUiWords()
  const count = `${table.seated}/${table.seats}`
  const startable = startableWith(table, least)
  return (
    <div className="flex flex-wrap items-center gap-3">
      <PartyWait size="2xl" stop="aside" label={words.play.waitingGroup} count={count} onCancel={onCancel} />
      {startable !== null && (
        <Button size="2xl" variant="outline" disabled={busy} onClick={onStart}>
          {t.startWith(startable)}
        </Button>
      )}
    </div>
  )
}

/**
 * The play zone of the signed-in home: one central interface in a card that takes the height of what is left of the screen, with the same margin at its two sides and a little more under it, in the left column of the home (the right one is `HomeAside`'s: PLT-21, PLT-119, PLT-135). Its four parts are spread over the
 * height of the card: a switch that fits its cases (Normal, Ranked, Custom) at the top, then at a fixed distance (the "2xl" step, 3rem) the "Board games" (four slots to begin with: the games that are picked as tiles and, after them, the slots that are free, each
 * of which opens the panel of the games, a fifth, free, when the four are taken, five games at the most; a press on a tile opens its settings, in a window: its speed, its expansions and, for a search, the most players at a table), then the "Players" (the row of players, every place of one size too,
 * as large as the row allows, five to begin with and one more each time they are all taken, twelve at the most in lines of the same length (two of six, or three of four in a narrow card), the member first), both with a little room at their sides, and at the foot of the card the button, at its right, with what says why it is off at its left. The places are the member's group in every mode, and a press on a friend in the panel of a free place invites them to it at once. Normal and Ranked look for a table among players the member does not know, in as many games as they pick; Custom starts a game of one game for the group (PLT-141: the group is the table, so it has no number of seats or kind of access to set).
 * A game that the group cannot play (it is larger than the game's most players) stays in the list and as a tile, off, with the reason, in every mode; the same reason is at the right of the button. The button says "Play" (Normal and Ranked) or "Start game" (Custom), and is off when no game is left, for a member of a group who is not its leader, and, in Custom, when the group is smaller than the game needs or a member is in a game or offline
 * (`@pbgo/core/lib/play-eligibility`). "Start game" opens a private table for the group with the game's own route and the member stays here: with a group the button becomes the wait for it (`PartyWait`: who is awaited and how many are seated, with a cross that gives the table up, and, after a minute, "Start with N"), while each member's own tab sits down at the table
 * by itself and everybody is taken to the board's start screen when it fills (`PartySync`, `lib/party.ts`); alone, in a game that takes one player, the table is started at once. The search is the platform's one queue (`lib/matchmaking.ts`): while one is on, whichever page began it, the zone shows
 * its games and its kind and cannot be changed until it is stopped, and so does the wait for a group's table.
 */
export function HomePlay({
  games,
  account,
  figures,
  className,
}: {
  games: readonly PlayGame[]
  account: { id: string; nickname: string; avatarUrl?: string | null }
  /** The players online and the members, which the foot of the zone says while no search runs (`OnlineCount`). */
  figures: HubFigures
  className?: string
}) {
  const router = useRouter()
  // A member's home on a phone, behind the flag of the app (`webAppInstall`): no card, no headings, the switch, the games and the players centred in the height between the navbar and the button, a short line between the games and the players, the button over the tab bar
  const mobile = useFeatureFlag("webAppInstall")
  const t = useHomeTexts()
  const words = useUiWords()
  const MODES = modesOf(words)
  const { friends, group } = useSocial(account)
  const groups = useGroupActions()
  const [copied, copy] = useCopied()
  const { guard, demand, fail, dialog: ageDialog } = useAgeGate()
  const queue = useQueue()
  const seconds = useQueueSeconds(queue)
  const searching = queue !== null
  const help = searchHelp(queue, seconds, words.play.wait)
  // The table that the leader of the member's group opened for it (PLT-141): the leader's wait for the group, which `PartySync` keeps read, or the member's own at it
  const party = usePartyTable()
  const leadingAt = party !== null && party.host && party.status === "lobby" ? party : null
  const leading = leadingAt !== null

  const [mode, setMode] = useState<PlayZoneMode>("normal")
  // A search sits the member at a table of each game, so it holds five at the most (`SEARCH_MAX_GAMES`): the first five are in to begin with
  const [picked, setPicked] = useState<readonly string[]>(() => games.slice(0, SEARCH_MAX_GAMES).map((game) => game.slug))
  const [customSlug, setCustomSlug] = useState<string | null>(null)
  // The settings of a game are the member's whichever kind of play they are for, so they are kept by game
  const [configs, setConfigs] = useState<Readonly<Record<string, GameConfig>>>({})
  // The table of the group is being opened, or a start is on its way
  const [opening, setOpening] = useState(false)
  // Whether the panel of the games is open: every free slot opens it, the first one being its trigger
  const [adding, setAdding] = useState(false)

  // What the zone shows is the search when there is one, the table that the leader is waiting at when there is one, else what the member has set up so far. Neither can be changed until it is stopped
  const locked = searching || leading
  const shownMode = queue ? queue.mode : leading ? "custom" : mode
  const searchMode = searchModeOf(shownMode)
  const chosen = queue ? queue.games.map((game) => game.slug) : leadingAt ? [leadingAt.game] : searchMode ? picked : customSlug ? [customSlug] : []
  const shown = games.filter((game) => chosen.includes(game.slug))
  const customGame = games.find((game) => game.slug === customSlug)
  const configOf = (slug: string): GameConfig => configs[slug] ?? USUAL
  // The most players at a table that a search accepts in a game: the number set, else the game's most, which asks nothing
  const maxPlayersOf = (game: PlayGame) => Math.min(game.range.max, configOf(game.slug).maxPlayers ?? game.range.max)
  const isUsual = (game: PlayGame) => configOf(game.slug).pace === USUAL.pace && configOf(game.slug).expansions.length === 0 && maxPlayersOf(game) === game.range.max

  // The member and the people who play with them, whichever the kind of play: their group (the leader first) and the friends invited to it who have not answered
  const members = group ? orderedMembers(group).filter((member) => !member.you) : []
  const waiting = friends.filter((friend) => friend.pending === "invited")
  const me: SlotPlayer = { id: "you", name: account.nickname, avatarUrl: account.avatarUrl, you: true, leader: searchMode ? (group ? youLead(group) : false) : !group || youLead(group) }
  const slotOf = (friend: Friend | GroupMember, rest: Partial<SlotPlayer> = {}): SlotPlayer => ({ id: friend.id, name: friend.nickname, tag: friend.tag, avatarUrl: friend.avatarUrl, status: friend.status, ...rest })
  const players: SlotPlayer[] = [me, ...members.map((member) => slotOf(member, { leader: member.leader })), ...waiting.map((friend) => slotOf(friend, { pending: true }))]
  // Five places to begin with and one more each time they are all taken, whichever the kind of play: the places are the member's group
  const size = placesFor(players.length)

  // What the group cannot do: games it is too large for stay, off, a member who is in a game stops the search and the start of a game, so does one who is offline (the start needs everybody to sit down), and only the leader of a group looks for a game or starts one
  const playGroup: PlayGroup = {
    size: group ? group.members.length : 1,
    inGame: members.filter((member) => member.status === "playing").map((member) => member.nickname),
    offline: members.filter((member) => member.status === "offline").map((member) => member.nickname),
    leads: group ? youLead(group) : true,
  }
  const refusals = new Map(games.flatMap((game) => { const refusal = gameRefusal(playGroup, game.range); return refusal ? [[game.slug, t.blocks.tooLarge(refusal.players, refusal.max)] as const] : [] }))
  const searchBlocked = searchMode ? searchBlock(playGroup) : null
  const tableBlocked = shownMode === "custom" ? tableBlock(playGroup, customGame?.range ?? null) : null
  const asked = shown.filter((game) => !refusals.has(game.slug))
  const refused = shown.filter((game) => refusals.has(game.slug))
  // A member who sits at the table of the group is told they wait for the others, in place of the reason that only the leader starts
  const seatedAt = party !== null && !party.host && party.you && party.status === "lobby" ? party : null
  const reasons = searchBlocked ? [searchBlockText(searchBlocked, t, words)] : tableBlocked ? [tableBlockText(tableBlocked, t, words)] : [...refused.slice(0, 2).map((game) => `${game.name}: ${refusals.get(game.slug)}`), ...(refused.length > 2 ? [t.moreRefused(refused.length - 2)] : [])]
  const notices = searching || leading || seatedAt ? [] : reasons

  // The slots of the games: four to begin with and a fifth, free, when they are all taken, five at the most (`SEARCH_MAX_GAMES`), counted from the games of the search whatever the kind of play, so that the zone under them never moves when the kind changes. A table of one's own
  // holds one game: of its free slots only the one that can be pressed is drawn, the others are invisible, there for the room of the rows. The games that are picked have the first slots and the free ones come after them; the ones of a search stay drawn while it is on, off, since it is read and not set
  const slots = gameSlotsFor(searchMode ? shown.length : picked.length, SEARCH_MAX_GAMES)
  const freeSlots = Math.max(0, slots - shown.length)
  const pressable = searchMode ? freeSlots : shown.length === 0 ? 1 : 0
  const addLabel = searchMode ? t.addGame : t.chooseGame

  const options: ComboboxOption[] = games.map((game) => ({
    value: game.slug,
    label: game.name,
    cover: { picture: game.picture, logo: game.logo },
    ...(refusals.has(game.slug) ? { unavailable: refusals.get(game.slug) } : shownMode === "ranked" ? { description: game.rank ? rankLabel(game.rank) : words.play.unranked } : {}),
  }))

  function pickCustom(slug: string | undefined) {
    setCustomSlug(slug ?? null)
  }

  /** The settings panel of a game's tile: for a search the most players at a table, above the speed (not for a ranked search, which is played at the usual speed), and the expansions. The people of a table of one's own are the member's group: it has no number of players to set. */
  function settingsOf(game: PlayGame) {
    return (
      <LobbySettings
        // The settings of a game are that game's, and the speed is left out of a ranked search's: another game or kind starts the panel again
        key={`${game.slug}:${shownMode}`}
        editable
        speed={shownMode !== "ranked"}
        beforeSpeed={
          searchMode && game.range.max > game.range.min ? (
            <LobbyPlayerCount
              title={t.maxPlayers}
              label={t.maxPlayersLabel}
              range={game.range}
              count={maxPlayersOf(game)}
              onCountChange={(count) => setConfigs((all) => ({ ...all, [game.slug]: { ...configOf(game.slug), maxPlayers: count } }))}
            />
          ) : undefined
        }
        pace={configOf(game.slug).pace}
        chosen={configOf(game.slug).expansions}
        expansions={game.expansions}
        onChange={(value) => setConfigs((all) => ({ ...all, [game.slug]: { ...configOf(game.slug), pace: value.pace, expansions: value.expansions } }))}
        onLockedPick={(_id, locked) => void demand(ageRefusalOf(locked.kind))}
      />
    )
  }

  /** The panel of a free place, the same in every mode: the friends who are in no group, right away, with a link to copy for someone who has no account yet. One press invites the friend to the member's group, which the row then shows as a faint picture until they answer. */
  const picker = (
    <FriendPicker
      friends={friends.filter((friend) => friend.group === undefined)}
      invited={new Set(waiting.map((friend) => friend.id))}
      limit={FRIENDS_LISTED}
      onInvite={groups.inviteFromPicker}
      link={{ onCopy: copy, copied }}
    />
  )

  /** What a press on a person of the row opens, in every mode: in a group, their profile and, for the leader, the lead and the way out of the group; the member's own place has "Leave group". A friend who was invited and has not answered has none, nor does a member with no group. */
  function menuOf(player: SlotPlayer) {
    if (player.pending || !group) return null
    if (player.you) return <DropdownMenuItem onSelect={() => groups.leave()}>{t.leaveGroup}</DropdownMenuItem>
    const member = group.members.find((candidate) => candidate.id === player.id)
    if (!member) return null
    return (
      <>
        <DropdownMenuItem onSelect={() => groups.viewProfile(member)}>{t.viewProfile}</DropdownMenuItem>
        {youLead(group) && (
          <>
            <DropdownMenuItem onSelect={() => groups.makeLeader(member)}>{t.makeLeader}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => groups.kick(member)}>
              {t.removeFromGroup}
            </DropdownMenuItem>
          </>
        )}
      </>
    )
  }

  async function search() {
    if (!searchMode) return
    // A game for adults needs the member's date of birth before the search begins
    if (asked.some((game) => game.refusal === "date") && !(await demand("date"))) return
    // What the member set on each tile goes with the search: a speed other than the usual one (not in a ranked search, which is played at it), the expansions and a limit on the players at a table
    const criteria = Object.fromEntries(
      asked.flatMap((game) => {
        const config = configOf(game.slug)
        const entry: QueueCriteria = { ...(searchMode === "normal" && config.pace !== USUAL.pace ? { pace: config.pace } : {}), ...(config.expansions.length > 0 ? { expansions: [...config.expansions] } : {}), ...(maxPlayersOf(game) < game.range.max ? { maxPlayers: maxPlayersOf(game) } : {}) }
        return Object.keys(entry).length > 0 ? [[game.slug, entry] as const] : []
      }),
    )
    try {
      await guard(() => startSearch(asked.map(({ slug, name }) => ({ slug, name })), searchMode, {}, criteria))
    } catch (error) {
      fail(error)
    }
  }

  /**
   * "Start game" (Custom, PLT-141): the group is the table. It opens a private table of the game with the game's own route, with one seat for each person of the member's group (the game's settings give the speed, its expansions the engine's options), and the member stays on the home:
   * with a group, the table waits for the others, whose own tabs sit down at it by themselves (`PartySync`), and the ready check begins when the last one is seated; alone, in a game that takes one player, the table is started at once. Either way everybody ends at the board's start screen.
   */
  async function open() {
    if (!customGame) return
    const config = configOf(customGame.slug)
    const together = playGroup.size > 1
    const settings = creationSettings(PRIVATE_TABLE, config.pace, playGroup.size, customGame.range, together)
    const api = createApi(customGame.slug)
    let code: string | null = null
    setOpening(true)
    try {
      // A game for adults asks for the member's date of birth when it is missing (PLT-125): they give it, and the call goes on
      const table = await guard(() => api.create({}, settings))
      code = table.code
      const options = engineOptionsOf({ expansions: config.expansions, helpers: [] }, { expansions: customGame.expansions.map(({ id }) => id), helpers: [] }, Object.keys(table.options))
      if (Object.keys(options).length > 0) await guard(() => api.options(table.code, options)).catch(fail)
      if (together) {
        // The wait is drawn at once, and read again from the server every few seconds from here (`PartySync`)
        setParty({ game: customGame.slug, code: table.code, status: "lobby", seats: settings.seats, seated: 1, you: true, host: true, waited: 0 })
        void readParty()
      } else {
        await guard(() => api.start(table.code))
        enterBoard(router, customGame.slug, table.code)
      }
    } catch (error) {
      fail(error)
      // A table that was opened and could not be started would only wait
      if (code && !together) void api.leave(code).catch(() => {})
    } finally {
      setOpening(false)
    }
  }

  /** The leader gives the table up: it goes, with the seats of the group, and the others' tabs stop waiting. */
  async function cancel() {
    try {
      await cancelParty()
    } catch (error) {
      fail(error)
    }
  }

  /** The leader starts with the people who came, after the wait: the ready check begins, and everybody seated is taken to the start screen. */
  async function startWithThem() {
    setOpening(true)
    try {
      await startParty()
    } catch (error) {
      fail(error)
    } finally {
      setOpening(false)
    }
  }

  return (
    <Card
      role="region"
      aria-labelledby="home-play"
      className={cn(
        "min-w-0 lg:min-h-[calc(100svh-var(--spacing-navbar)-1rem-var(--spacing-gutter)-1rem)] gap-0 overflow-visible py-0 [--cutout:var(--card)]",
        mobile && "max-md:min-h-0 max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:shadow-none max-md:[--cutout:var(--background)]",
        className,
      )}
    >
      {/* The switch, the games and the players follow one another from the top, the games at the "2xl" distance (`mt-12`, 3rem) from the switch and the players at 2rem (`mt-8`) from the games, and the button is at the foot with what is left of the height above it (never under 1.5rem). The games and the players have a little room at their sides */}
      <div className={cn("flex flex-1 flex-col p-6 pb-7", mobile && "max-md:p-0")}>
        <h2 id="home-play" className="sr-only">
          {t.play}
        </h2>
        <ModeSwitch
          options={MODES}
          value={shownMode}
          onValueChange={setMode}
          disabled={locked}
          aria-label={words.play.whatToPlay}
          className={cn("justify-start", mobile && "max-md:mt-5 max-md:[@media(max-height:52rem)]:mt-3 max-md:justify-center max-md:[&_[data-slot=toggle-group-item]]:h-10 max-md:[&_[data-slot=toggle-group-item]]:px-4 max-md:[&_[data-slot=toggle-group-item]]:text-[0.9375rem] max-md:[&_[data-slot=toggle-group]]:p-1")}
        />
        <section aria-labelledby="home-games" className={cn("@container mt-12 flex flex-col gap-4 px-2 [@media(max-height:56rem)]:mt-6 [@media(max-height:56rem)]:gap-3", mobile && "max-md:mt-9! max-md:px-0 max-md:[@media(max-height:52rem)]:mt-6!")}>
          <h3 id="home-games" className={cn("font-heading text-lg", mobile && "max-md:sr-only")}>
            {searchMode ? t.boardGames : t.boardGame}
          </h3>
          {games.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.noGames}</p>
          ) : (
            <>
              <div role="group" aria-label={t.gamesToPlay} className={cn(SLOTS, mobile && "max-md:w-full max-md:max-w-none! max-md:[@media(max-height:52rem)]:mx-auto max-md:[@media(max-height:52rem)]:max-w-80! max-md:gap-x-2.5 max-md:gap-y-4 max-md:[&_[data-slot=add-game]]:gap-1.5 max-md:[&_[data-slot=add-game]>span]:min-h-5")}>
                {shown.map((game, index) => (
                  <PickedGame
                    key={game.slug}
                    name={game.name}
                    picture={game.picture}
                    logo={game.logo}
                    showRank={shownMode === "ranked"}
                    rank={game.rank}
                    unavailable={refusals.get(game.slug)}
                    config={locked ? undefined : settingsOf(game)}
                    configured={!isUsual(game)}
                    onRemove={locked ? undefined : searchMode ? () => setPicked(picked.filter((slug) => slug !== game.slug)) : () => pickCustom(undefined)}
                    loading={index < 6 ? "eager" : "lazy"}
                    compact={mobile}
                  />
                ))}
                {Array.from({ length: freeSlots }, (_, index) =>
                  index >= pressable ? (
                    // Room only, for the second row and the rest of a table of one's own: not drawn, not pressed, not read
                    <AddGameTile key={`room-${index}`} label={addLabel} className="invisible" disabled />
                  ) : index === 0 ? (
                    <GameSelect
                      key="free-0"
                      options={options}
                      value={searchMode ? picked : customSlug ? [customSlug] : []}
                      onValueChange={(next) => (searchMode ? setPicked(next) : pickCustom(next[0]))}
                      max={searchMode ? SEARCH_MAX_GAMES : 1}
                      searchPlaceholder={t.searchGames}
                      empty={t.noMatch}
                      fullNote={t.fullNote(SEARCH_MAX_GAMES)}
                      aria-label={t.games}
                      open={adding && !locked}
                      onOpenChange={setAdding}
                    >
                      <AddGameTile label={addLabel} disabled={locked} />
                    </GameSelect>
                  ) : (
                    // The other free slots open the same panel, so only the first of them is a stop for the keyboard's Tab
                    <AddGameTile key={`free-${index}`} label={addLabel} disabled={locked} tabIndex={-1} onClick={() => setAdding(true)} />
                  ),
                )}
                {/* On a phone the grid is two whole rows of three: the slots past the search's own are there too, so that the rows are full; they open the panel while a game can still be added, and only keep their place, not drawn, past the most a search takes */}
                {mobile &&
                  Array.from({ length: Math.max(0, PHONE_GAME_SLOTS - slots) }, (_, index) =>
                    searchMode && freeSlots + index < SEARCH_MAX_GAMES - shown.length ? (
                      <AddGameTile key={`phone-${index}`} label={addLabel} disabled={locked} tabIndex={-1} onClick={() => setAdding(true)} className="md:hidden" />
                    ) : (
                      <AddGameTile key={`phone-${index}`} label={addLabel} disabled tabIndex={-1} aria-hidden="true" className="invisible md:hidden" />
                    ),
                  )}
              </div>
              <p aria-live="polite" className="sr-only">
                {chosen.length === 0 ? (searchMode ? t.pickOne : t.pickGame) : t.selected(chosen.length)}
              </p>
            </>
          )}
        </section>
        {/* A phone shorter than 52rem (an iPhone in the app, under its status bar) has every gap a little tighter and the games a little smaller, so that the screen holds it all with no scroll, the ranks of Ranked included */}
        {mobile && <div aria-hidden="true" className="mx-auto mt-6 h-1 w-14 rounded-full bg-foreground/15 md:hidden [@media(max-height:52rem)]:mt-5" />}
        <section aria-labelledby="home-players" className={cn("@container mt-8 flex flex-col gap-4 px-2 [@media(max-height:56rem)]:mt-5 [@media(max-height:56rem)]:gap-3", mobile && "max-md:mt-13! max-md:items-center max-md:px-0 max-md:[@media(max-height:52rem)]:mt-9!")}>
          <h3 id="home-players" className={cn("font-heading text-lg", mobile && "max-md:sr-only")}>
            {t.players}
          </h3>
          <PlayerSlots players={players} size={size} picker={picker} menu={menuOf} disabled={locked || opening} className={cn(mobile && "max-md:max-w-80 max-md:grid-cols-4! max-md:gap-x-4", mobile && players.length < 4 && "max-md:[&>li:nth-child(5)]:hidden")} />
        </section>
        <div aria-hidden="true" className={cn("min-h-6 grow [@media(max-height:56rem)]:min-h-4", mobile && "max-md:min-h-0")} />
        {/* The button is at the foot of the card, which is the foot of the screen, at its bottom right, with what says why it is off at its left (while it searches or waits, the cross that stops it comes in at its left, so that the button itself does not move). The consent banner floats over it like over the rest of the page (the owner's call, 2026-12-10). A card taller than the screen (a short window) keeps the button in view: `sticky` at the foot of the window, at every width, over what scrolls under it (the fade is the card's own grey, solid but for its first rem, which the `-mt-4` gives back, so that nothing of the row of players shows through the line of the players online). It has 1.75rem under it, a quarter of a rem more than the card has at its sides (`pb-7`, on this wrapper, which cancels the content's) */}
        <div
          className={cn(
            "sticky bottom-0 z-10 -mx-6 -mt-4 -mb-7 flex flex-wrap gap-x-6 gap-y-3 rounded-b-4xl bg-[linear-gradient(to_top,var(--card)_calc(100%-1rem),transparent)] px-6 pt-8 pb-7",
            mobile && "max-md:bottom-(--spacing-tab-bar) max-md:mx-0 max-md:mb-0 max-md:flex-nowrap max-md:gap-x-4 max-md:rounded-none max-md:bg-[linear-gradient(to_top,var(--background)_calc(100%-1rem),transparent)] max-md:px-0 max-md:pt-6 max-md:pb-4",
            searching && help.invite ? "items-end" : "items-center",
          )}
        >
          {((!searching && !seatedAt && !leadingAt) || notices.length > 0) && (
            // While nothing runs: the players online and the members, a green dot before them, refreshed every half minute, over what says why the button is off
            <div className="flex min-w-0 max-w-md flex-col gap-3">
              {!searching && !seatedAt && !leadingAt && (
                <>
                  <OnlineCount initial={figures} className={cn(mobile && "max-md:hidden")} />
                  {mobile && notices.length === 0 && <OnlineCount initial={figures} members={false} className="ml-1 md:hidden" />}
                </>
              )}
              {notices.length > 0 && (
                <div role="status" className="flex flex-col gap-1 text-sm text-muted-foreground">
                  {notices.map((text) => (
                    <p key={text} className={cn("ph-mask flex items-start gap-2", mobile && "max-md:items-center")}>
                      <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0 text-destructive", mobile && "max-md:mt-0 max-md:ml-1")} />
                      <span className={cn(mobile && "max-md:line-clamp-2 max-md:text-balance")}>{text}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
          {searching && (help.estimate || help.invite) && (
            // While it searches: about how long it may take and, when that is long, the link of the table to send a friend (`searchHelp`), one block whose heading is the estimate
            <div role="status" className="flex min-w-0 max-w-md flex-col">
              {help.invite ? (
                <QueueInviteHint invite={help.invite} heading={help.estimate ? words.play.estimated(help.estimate) : words.play.longWaitTitle} />
              ) : (
                <p className="text-sm text-foreground">{words.play.estimated(help.estimate ?? "")}</p>
              )}
            </div>
          )}
          {seatedAt && (
            // A member who sits at the table of their group waits for the others: no warning, it is not a reason
            <p role="status" className="flex min-w-0 max-w-md items-center gap-2 text-sm text-muted-foreground">
              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} aria-hidden="true" className="size-4 shrink-0 animate-spin" />
              {`${words.play.waitingGroup}, ${seatedAt.seated}/${seatedAt.seats}.`}
            </p>
          )}
          <div className="ml-auto flex">
            {leadingAt ? (
              <PartyWaiting table={leadingAt} least={games.find((game) => game.slug === leadingAt.game)?.range.min ?? 2} busy={opening} onCancel={cancel} onStart={startWithThem} />
            ) : searchMode ? (
              <QueueButton size="2xl" stop="aside" className={cn(mobile && PHONE_BUTTON)} searching={searching} seconds={seconds} disabled={asked.length === 0 || searchBlocked !== null} onSearch={search} onCancel={leaveQueue}>
                <HugeiconsIcon icon={PlayIcon} strokeWidth={2} data-icon="inline-start" aria-hidden="true" />
                {t.play}
              </QueueButton>
            ) : (
              <Button size="2xl" className={cn(mobile && PHONE_BUTTON)} disabled={opening || asked.length === 0 || tableBlocked !== null} onClick={open}>
                {t.startGame}
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </div>
      {groups.dialogs}
      {ageDialog}
    </Card>
  )
}
