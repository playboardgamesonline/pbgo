"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { initialsOf, type Account } from "@pbgo/accounts"
import { DEMO_ACCOUNT } from "@pbgo/accounts/demo"
import type { Friend } from "@pbgo/ui/friends"
import { Avatar, AvatarCount, AvatarFallback, AvatarImage } from "@pbgo/ui/platform/avatar"
import { Button } from "@pbgo/ui/platform/button"
import { ChatWindow } from "@pbgo/ui/platform/chat-window"
import { FriendsBar } from "@pbgo/ui/platform/friends-bar"
import { FriendsRow } from "@pbgo/ui/platform/friends-row"
import { ArrowRight01Icon, Download01Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { PresenceDot } from "@pbgo/ui/platform/friends-panel"
import { PanelPresence } from "@pbgo/ui/platform/panel-presence"
import { QueuePill } from "@pbgo/ui/platform/queue"
import { Separator } from "@pbgo/ui/platform/separator"
import { SideView } from "@pbgo/ui/platform/side-view"
import { SocialDock, SocialDockIdentity } from "@pbgo/ui/platform/social-dock"
import { SocialPanel, SocialPanelToggle, type SocialTab } from "@pbgo/ui/platform/social-panel"
import { queueGamesLabel, queueProgress } from "@pbgo/ui/queue"
import { useUiWords } from "@pbgo/ui/platform/ui-words"
import { unreadOf, type Conversation, type Message } from "@pbgo/ui/social"
import { cn } from "@pbgo/ui/utils"
import { AccountMenu } from "@/components/account-menu"
import { InstallAppDialog, useInstallApp } from "@/components/install-app"
import { LevelBadge } from "@/components/level-badge"
import { usePhoneCorner } from "@/components/phone-corner"
import { GAME_MENU_TEXTS } from "@/lib/i18n/game-menu"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { INSTALL_TEXTS } from "@/lib/i18n/install"
import { changeFriends, useFriendActions } from "@/components/friend-actions"
import { useReceivedRequestToasts } from "@/components/friend-toasts"
import { useGroupActions, useGroupNews } from "@/components/group-actions"
import { useInvitationActions, useReceivedInvitationToasts } from "@/components/invitation-actions"
import { OwnName } from "@/components/own-name"
import { SOCIAL_TEXTS } from "@/lib/i18n/social"
import { useSiteLocale } from "@/lib/i18n/site-locale"
import { readFolded, writeFolded } from "@/lib/folded-games"
import { leaveQueue, useQueue, useQueueSeconds } from "@/lib/matchmaking"
import { searchHelp } from "@/lib/search-help"
import { MESSAGE_MAX_LENGTH } from "@pbgo/core/lib/messages"
import { useChatThread } from "@/lib/use-chat-thread"
import { useCopied } from "@/lib/use-copied"
import { useSocial } from "@/lib/use-social"
import { OpenTableCapsule, useHomeTables } from "./home-open-tables"
import { PhoneSearchField, usePhoneSearchOffer } from "./phone-search"

/** A phone, upright or sideways: the compact layout of the games (`short`, `packages/core/styles/game.css`) and the screens before the board, which stand upright. */
const SMALL_SCREEN = "(max-height: 30rem), (max-width: 48rem)"

/** A window under `md`, where the row of the member's picture stands in place of the closed dock. */
const UNDER_MD = "(max-width: 47.99rem)"

function useMatches(media: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(media)
      query.addEventListener("change", notify)
      return () => query.removeEventListener("change", notify)
    },
    () => window.matchMedia(media).matches,
    () => false,
  )
}

/** The picture of a game on the hub: its icon in the catalog (`docs/catalog.md`). */
const gameIcon = (slug: string) => `/api/catalog/${slug}/icon`

/**
 * What a signed-in visitor has on the navbar, the way the Riot Client has it, in one container on the right (`SocialDock`) that is a bar while it is closed and a real side
 * panel while it is open, the same element changing from one to the other with a transition. Closed, the bar has the friends who are connected, each a small picture with the dot of its presence (three at the most, then "+N", which opens the panel), then the games their friends are in (`FriendsBar`, with the list of a
 * game's friends under the pointer), then, behind a thin line, their picture, with the count of what waits for them on its corner (messages not read, requests and invitations to answer, the requests to join their group included), which opens
 * the menu of their account (`AccountMenu`), and the button of the social panel (`SocialPanelToggle`: the icon of a panel on the right, which opens it and, once it is open, closes it).
 * Open, the bar is the header of the panel: the games fold away, the picture glides to the start of the bar and says who they are beside it (`SocialDockIdentity`: their name with its tag and
 * their status), the button stays where it was, and the panel (`SocialPanel`: friends game by game, messages, add a friend) is under it. A real account's friends and requests are the database's (PLT-23: `useSocial`, kept fresh while a tab is in view), and
 * what the buttons do is `useFriendActions`'s: the form that adds a friend, the answers to a request, and the menu of a friend (their profile, remove, block). A press on a friend, or on a conversation, opens the chat (`ChatWindow`) next to the panel: a real account's is read from the server while it is open and what is written is kept (PLT-25, `useChatThread`); the demo account of development has made-up friends and conversations, and a message it sends is kept for as long as the page is open.
 * On the screen of a game on a phone, the closed dock is the picture alone (`pictureOnly`): no friends, no games and no button, which the menu of the picture replaces with a row that opens the panel.
 * The group (PLT-23, `useGroupActions`) has no tab in the panel: it is managed from the row of places of the home's play zone. The visitor's friend rows have the Invite button (to their group) and the Join button (ask to join the group of a friend who is in one), and so has the menu of the chat,
 * and a toast tells who joined or left the group (`useGroupNews`). While the visitor looks for a game (the button of a game's page, `lib/matchmaking.ts`), the closed bar has a small pill for it before the games, and the panel a card at the top, over the tabs. Joining a friend's
 * table is not drawn: a table's code never reaches a friend, and the group is how people play together (the demo account's buttons call the routes, which say it is done). A visitor with no friend at a game has the button that invites a friend in the bar, which copies the address of the sign-in, where a friend can come and sign in.
 */
export function SiteSocial({ account, game, phone = false, phoneRow = true }: { account: Account; /** The rows of a game's screen for the menu of the picture, above the pages of the account: its sound, its language, its setup, the way out (`HudMenu` of core) */ game?: React.ReactNode; /** A phone's row in place of the closed dock under `md` (the flag `web-app-install`): the picture, which opens the panel, what the friends are doing (`FriendsRow`) and the offer to install the web app */ phone?: boolean; /** Whether that row is drawn: a game's page has a bar of its own on a phone (`GamePhoneBar`), and none of it */ phoneRow?: boolean }) {
  const social = useSocial(account)
  const locale = useSiteLocale()
  const t = SOCIAL_TEXTS[locale]
  const words = useUiWords()
  const friends = useFriendActions()
  const [copied, copy] = useCopied()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<SocialTab>("friends")
  // The games of the list that the visitor folded: the panel is unmounted when the dock closes, so they are kept here, and in the browser for the next visit
  const [folded, setFolded] = useState<ReadonlySet<string>>(readFolded)
  // The friend of the chat is kept after it is closed, so that the window has someone to show while it leaves
  const [chatWith, setChatWith] = useState<Friend | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const [sent, setSent] = useState<Record<string, readonly Message[]>>({})
  const [read, setRead] = useState<ReadonlySet<string>>(new Set())
  const preview = account.id === DEMO_ACCOUNT.id
  // A toast for each friend request that comes in while the page is open (the demo account has none that come in: its requests are made up)
  const answerRequest = useCallback((action: "accept" | "decline", who: { nickname: string; tag: number }) => changeFriends(action, who, undefined, locale), [locale])
  useReceivedRequestToasts(preview ? null : account.id, answerRequest)
  // The invitations to a table: the card of the panel, a toast for each that comes in while the page is open (the demo account has none that come in), and what sits the visitor down at the table of one they accepted
  const invitations = useInvitationActions()
  useReceivedInvitationToasts(preview ? null : account.id, invitations.answer, gameIcon)
  // The group: what its buttons do, and a toast for what changes in it that the member did not do themselves
  const groups = useGroupActions()
  useGroupNews(preview ? null : account.id)
  const nothing = () => {}
  // On the screen of a game held on a phone the closed dock is the picture alone: the panel is opened from its menu
  const smallScreen = useMatches(SMALL_SCREEN)
  const pictureOnly = game !== undefined && smallScreen
  // On a phone the member's space is a view of its own that comes from the right (`SideView`), and not the dock grown into a panel. A link followed from it (the profile, the settings) closes it
  const underMd = useMatches(UNDER_MD)
  const asView = phone && game === undefined && underMd
  // A conversation opened in the view leaves with it: on a phone it would cover the page and its tab bar
  const closeView = () => {
    setOpen(false)
    setChatOpen(false)
  }
  const pathname = usePathname()
  const [openedOn, setOpenedOn] = useState(pathname)
  if (openedOn !== pathname) {
    setOpenedOn(pathname)
    if (asView && open) closeView()
  }
  // The phone's offer to install the web app, where the browser can and the site is not already the app (`useInstallApp`)
  const { way: installable, install } = useInstallApp()
  // On the home, the open tables the member can sit down at, which the row at the top offers when none of their friends is connected
  // A page with a search screen (Games, Tables, Tournaments: `PhoneSearch`) has its field after the picture, in place of what the friends are doing and of the offer to install the app
  const search = usePhoneSearchOffer()
  // The career has the member's level at the top right, and neither the friends nor the offer to install the app
  const corner = usePhoneCorner()
  const openTables = useHomeTables().filter((table) => table.joinable)
  const [installHelp, setInstallHelp] = useState(false)
  // The search for a game that the visitor has begun, wherever they began it (the button of a game's page, the home's Play): the bar shows it while the panel is closed, and the panel has a card for it
  const queue = useQueue()
  const seconds = useQueueSeconds(queue)
  const searching = queue ? { game: queueGamesLabel(queue.games), mode: words.modes[queue.mode], progress: queueProgress(queue), ...searchHelp(queue, seconds, words.play.wait), seconds, onCancel: leaveQueue } : undefined

  // The conversations as the visitor has made them in this page: what they sent is in them, what they opened is read, and a friend they wrote to first has one
  const conversations = useMemo<Conversation[]>(() => {
    // A real account's conversations are the server's: the last message of each, and what is not read
    if (!preview) return [...social.conversations]
    const known = new Set<string>()
    const all: Conversation[] = social.conversations.map((conversation) => {
      known.add(conversation.friend.id)
      return {
        ...conversation,
        unread: read.has(conversation.friend.id) ? 0 : conversation.unread,
        messages: [...conversation.messages, ...(sent[conversation.friend.id] ?? [])],
      }
    })
    for (const friend of social.friends) {
      const messages = sent[friend.id] ?? []
      if (!known.has(friend.id) && messages.length > 0) all.push({ id: `new-${friend.id}`, friend, unread: 0, messages })
    }
    return all
  }, [social, sent, read, preview])
  const waiting = unreadOf(conversations) + social.requests.filter((request) => request.direction === "incoming").length + social.invitations.length

  // Escape folds the dock, unless a menu or a panel of the page is what it closes, and gives the focus back to the button that opened it
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector('[data-slot="dropdown-menu-content"], [data-slot="popover-content"], [data-slot="dialog-content"], [data-slot="moving-card"]')) return
      setOpen(false)
      toggle.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  const openChat = (friend: Friend) => {
    setChatWith(friend)
    setChatOpen(true)
    setRead((all) => new Set(all).add(friend.id))
  }
  // A real account's chat: the friend as the list shows them now (their presence changes), the conversation read from the server while the window is open, and what the member writes
  const chatFriend = chatWith && (social.friends.find((friend) => friend.id === chatWith.id) ?? chatWith)
  const thread = useChatThread(preview ? null : chatFriend, { active: chatOpen, onGone: () => setChatOpen(false) })
  // The panel on its friends tab: what the "+N" of the bar opens
  const showFriends = () => {
    setTab("friends")
    setOpen(true)
  }
  // A press on a connected friend of the bar opens their conversation
  const showFriend = (friend: Friend) => openChat(friend)
  const send = (friend: Friend, text: string) =>
    setSent((all) => ({ ...all, [friend.id]: [...(all[friend.id] ?? []), { id: `${friend.id}-${Date.now()}`, from: "me", text, at: new Date().toISOString() }] }))

  const picture = (
    <>
      {account.avatarUrl && <AvatarImage src={account.avatarUrl} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback>{initialsOf(account.nickname)}</AvatarFallback>
    </>
  )

  const panel = (
    <SocialPanel
      bare
      id="social-panel"
      queue={searching}
      tab={tab}
      onTabChange={setTab}
      friends={social.friends}
      gameIcon={gameIcon}
      conversations={conversations}
      requests={social.requests}
      invitations={social.invitations}
      onAnswerInvitation={(invitation, answer) => invitations.answer(invitation, answer)}
      onOpenChat={openChat}
      onViewProfile={friends.viewProfile}
      onRemove={friends.remove}
      onBlock={friends.block}
      folded={folded}
      onFoldedChange={(next) => {
        setFolded(next)
        writeFolded(next)
      }}
      onJoin={groups.askToJoin}
      onInvite={groups.invite}
      onNote={preview ? nothing : undefined}
      onSendRequest={friends.sendRequest}
      onAnswerRequest={friends.answer}
      onShareLink={copy}
      shareLabel={copied ? words.social.linkCopied : words.social.inviteFriend}
    />
  )
  // The conversation that is open: over the page or, on a phone, over the member's space while that is what is open, since a view holds the pointer and the focus
  const chat = (
    <PanelPresence
      open={chatOpen}
      from="bottom"
      className={cn(
        "fixed bottom-6 z-50 h-96 max-h-[calc(100svh-3rem)] transition-[right] duration-slow ease-standard",
        "max-md:right-6 max-md:left-6 md:w-80",
        open ? "md:right-[22.5rem]" : "md:right-6"
      )}
    >
      {chatWith && chatFriend && (
        <ChatWindow
          className="h-full"
          friend={chatFriend}
          messages={preview ? (conversations.find((conversation) => conversation.friend.id === chatWith.id)?.messages ?? []) : thread.messages}
          maxLength={MESSAGE_MAX_LENGTH}
          onSend={(text) => (preview ? send(chatWith, text) : thread.send(text))}
          onClose={() => setChatOpen(false)}
          onJoin={groups.askToJoin}
          onInvite={groups.invite}
          onRemove={preview ? nothing : (friend) => friends.remove(friend)}
          onBlock={preview ? nothing : (friend) => friends.block(friend)}
        />
      )}
    </PanelPresence>
  )

  return (
    <>
      {phone && phoneRow && (asView || !open) && (
        // On a phone the closed dock gives its place to a row across the bar: the picture (with what waits for the member), which opens their space over the page (`SideView`), what the friends are doing, then the offer to install the app
        <div className="pointer-events-none flex min-w-0 flex-1 items-center gap-2 md:hidden">
          <button
            type="button"
            aria-label={t.accountOf(account.nickname, waiting)}
            onClick={showFriends}
            className="pointer-events-auto shrink-0 rounded-full p-0.5 ring-2 ring-foreground outline-none focus-visible:ring-ring"
          >
            <Avatar size="lg" className="[--cutout:var(--background)]">
              {picture}
              <AvatarCount count={waiting} />
            </Avatar>
          </button>
          {/* A page with a search screen (Games, Tables, Tournaments) has its search field in place of the capsules and the offer to install */}
          {search ? (
            <PhoneSearchField label={search.label} placeholder={search.placeholder} />
          ) : corner ? (
            <div className="ml-auto">
              <LevelBadge text={corner} />
            </div>
          ) : (
            // The capsules run on under the button to install the app and fade out by its middle
            <div className="relative flex min-w-0 flex-1 items-center">
              <FriendsRow
                friends={social.friends}
                gameIcon={gameIcon}
                onOpen={showFriends}
                fallback={openTables.length > 0 ? openTables.map((table) => <OpenTableCapsule key={table.id} table={table} icon={gameIcon(table.game.slug)} />) : undefined}
                className={cn("flex-1 py-1", installable && "mr-5.5 pr-12 mask-r-from-[calc(100%-5.5rem)] mask-r-to-100%")}
              />
              {installable && (
                <button
                  type="button"
                  aria-label={INSTALL_TEXTS[locale].action}
                  title={INSTALL_TEXTS[locale].action}
                  onClick={async () => (await install()) || setInstallHelp(true)}
                  className="pointer-events-auto absolute top-1/2 right-0 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border glass text-foreground shadow-surface outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  <HugeiconsIcon icon={Download01Icon} strokeWidth={2} className="size-5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {phone && <InstallAppDialog way={installable} open={installHelp} onOpenChange={setInstallHelp} locale={locale} />}
      <SocialDock
        open={open && !asView}
        className={cn(phone && (asView || !open) && "max-md:hidden")}
        pictureOnly={pictureOnly}
        games={
          <>
            {/* The bar grows to the left, over the navbar's tabs, in a window narrower than 1024px: there the button of the page and the panel's card show the wait, and the bar has no pill */}
            {searching && <QueuePill game={searching.game} mode={searching.mode} progress={searching.progress} seconds={searching.seconds} onCancel={searching.onCancel} className="max-lg:hidden" />}
            <FriendsBar
              friends={social.friends}
              gameIcon={gameIcon}
              onJoin={preview ? nothing : undefined}
              onOpenFriend={showFriend}
              onMoreFriends={() => showFriends()}
              onShareLink={copy}
              shareLabel={copied ? words.social.linkCopied : words.social.inviteFriend}
              shared={copied}
            />
            <Separator orientation="vertical" className="mx-1 h-6 self-center" />
          </>
        }
        profile={
          <AccountMenu account={account} beside={open ? '[data-slot="social-dock"]' : undefined} game={game} onFriends={pictureOnly && !open ? showFriends : undefined}>
            <button
              type="button"
              aria-label={t.accountOf(account.nickname, waiting)}
              className="flex min-w-0 items-center rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <Avatar>
                {picture}
                <AvatarCount count={waiting} />
                <PresenceDot status="online" />
              </Avatar>
              <SocialDockIdentity>
                <OwnName account={account} className="text-lg leading-tight font-strong text-foreground" />
                <span className="truncate text-xs text-muted-foreground">{t.online}</span>
              </SocialDockIdentity>
            </button>
          </AccountMenu>
        }
        toggle={<SocialPanelToggle ref={toggle} open={open} aria-controls="social-panel" onClick={() => setOpen((value) => !value)} />}
      >
        {panel}
      </SocialDock>
      {(!asView || !open) && chat}
      {asView && (
        <SideView
          open={open}
          onClose={closeView}
          title={t.accountOf(account.nickname, waiting)}
          backLabel={GAME_PAGE_TEXTS[locale].back}
          action={
            <AccountMenu account={account} onLeave={closeView}>
              <Button variant="secondary" size="icon-lg" className="size-12 rounded-full" aria-label={GAME_MENU_TEXTS[locale].more}>
                <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} className="size-5.5" />
              </Button>
            </AccountMenu>
          }
          over={chat}
        >
          <Link href="/me/profile" onClick={closeView} className="mx-4 mb-4 flex min-w-0 items-center gap-4 rounded-2xl p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:bg-muted/50">
            <Avatar size="xl">
              {picture}
              <PresenceDot status="online" />
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <OwnName account={account} className="text-xl leading-tight font-strong text-foreground" />
              <span className="text-sm text-muted-foreground">{t.online}</span>
            </span>
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
          {panel}
        </SideView>
      )}
      {friends.dialog}
      {invitations.joining}
    </>
  )
}
