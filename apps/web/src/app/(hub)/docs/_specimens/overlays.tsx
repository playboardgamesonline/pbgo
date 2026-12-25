// The live specimens of the overlays pages of the design docs (`docs/design`): one component for each piece the markdown shows, registered by name below. The words around them are the page's.

import type { Specimens } from "@pbgo/docs/markdown"
import { profilePath } from "@pbgo/accounts"
import { DEMO_AVATARS } from "@pbgo/accounts/demo-avatars"
import { Button } from "@pbgo/ui/platform/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@pbgo/ui/platform/dialog"
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@pbgo/ui/platform/popover"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"
import { SeatAvatar } from "@pbgo/ui/platform/table-card"
import { UserCard } from "@pbgo/ui/platform/user-card"
import { seatsOf } from "@pbgo/ui/tables"
import { BottomSheetDemo } from "./bottom-sheet-demo"
import { SideViewDemo } from "./side-view-demo"
import { CookieBannerDemo } from "./cookie-banner-demo"
import { MenuDemo } from "./menu-demo"
import { SatisfactionSurveyDemo } from "./satisfaction-survey-demo"
import { FriendRequestReceivedDemo, FriendRequestSentDemo, GameInvitationDemo, GroupInvitationDemo, JoinRequestDemo, ToastFixedDemo, ToastKindsDemo } from "./toast-demo"
import { Frame } from "./text"

const ROW = "flex flex-wrap items-center gap-3"

function SideViewDefault() {
  return (
    <Frame className={ROW} code={`<SideView open={open} onClose={() => setOpen(false)} title="Your profile" backLabel="Back">
  …
</SideView>`}>
      <SideViewDemo />
    </Frame>
  )
}

function BottomSheetDefault() {
  return (
    <Frame className={ROW} code={`<BottomSheet open={open} onClose={() => setOpen(false)} title="Create a table">
  …
  <div className="sticky bottom-0 mt-auto p-6">
    <Button size="2xl" className="w-full">Open a table</Button>
  </div>
</BottomSheet>`}>
      <BottomSheetDemo />
    </Frame>
  )
}

function DialogDefault() {
  return (
    <Frame className={ROW} code={`<Dialog>
  <DialogTrigger asChild>
    <Button variant="outline">All achievements</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Achievements</DialogTitle>
      <DialogDescription>Nine of twelve earned on this game.</DialogDescription>
    </DialogHeader>
    …
  </DialogContent>
</Dialog>`}>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">All achievements</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Achievements</DialogTitle>
            <DialogDescription>Nine of twelve earned on this game.</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">The badges earned, the latest first, then the ones still to earn.</p>
        </DialogContent>
      </Dialog>
    </Frame>
  )
}

function DropdownMenuRows() {
  return (
    <Frame code={`<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="outline">Table options</Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent className="w-60">
    <DropdownMenuLabel>Table</DropdownMenuLabel>
    <DropdownMenuItem>Copy link</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuRadioGroup value={view} onValueChange={setView}>
      <DropdownMenuRadioItem value="grid">Grid</DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="list">List</DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="destructive">Leave the table</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>`}>
      <MenuDemo />
    </Frame>
  )
}

function PopoverHeaderAndChips() {
  return (
    <Frame className={ROW} code={`<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline">Players</Button>
  </PopoverTrigger>
  <PopoverContent aria-label="Number of players">
    <PopoverHeader>
      <PopoverTitle>Number of players</PopoverTitle>
      <Button variant="ghost" size="sm">Clear</Button>
    </PopoverHeader>
    <ToggleGroup type="single" aria-label="Number of players">…</ToggleGroup>
  </PopoverContent>
</Popover>`}>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Players</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Number of players">
          <PopoverHeader>
            <PopoverTitle>Number of players</PopoverTitle>
            <Button variant="ghost" size="sm">
              Clear
            </Button>
          </PopoverHeader>
          <ToggleGroup type="single" defaultValue="4" aria-label="Number of players">
            {["1", "2", "3", "4", "5", "6", "7", "8+"].map((count) => (
              <ToggleGroupItem key={count} value={count}>
                {count}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </PopoverContent>
      </Popover>
    </Frame>
  )
}

function ToastKinds() {
  return (
    <Frame code={`import { toast } from "@pbgo/ui/platform/sonner"

toast.success("Invitation link copied")
toast.error("The table could not be saved")
const id = toast.loading("Opening the table")
toast.success("The table is open", { id })
toast.success("Check your e-mail", { description: "We sent a link to confirm your new address." })
toast.error("The date of birth is needed", { action: { label: "Sign in", onClick } })`}>
      <ToastKindsDemo />
    </Frame>
  )
}

function ToastFixed() {
  return (
    <Frame code={`toast.info("A new version of the site is out", { fixed: true })`}>
      <ToastFixedDemo />
    </Frame>
  )
}

function ToastFriendRequestSent() {
  return (
    <Frame code={`<FriendRequestSentToast person={person} onCancel={takeBack} />

// raised as a toast: it goes by itself, after the time that leaves the button within reach
toast.custom(
  (id) => <FriendRequestSentToast person={person} onCancel={takeBack} onDone={() => toast.dismiss(id)} />,
  { duration: TOAST_DURATION.request },
)`}>
      <FriendRequestSentDemo />
    </Frame>
  )
}

function ToastFriendRequestReceived() {
  return (
    <Frame code={`showFriendRequestReceived({
  person,
  onAccept: () => answer("accept"),
  onDecline: () => answer("decline"),
})`}>
      <FriendRequestReceivedDemo />
    </Frame>
  )
}

function ToastGameInvitation() {
  return (
    <Frame code={`showGameInvitation({
  from: person,
  game: { name: "Courtisans", iconUrl },
  onAccept: () => join(),
  onDecline: () => refuse(),
  onDismiss: () => forget(),
})`}>
      <GameInvitationDemo />
    </Frame>
  )
}

function ToastGroupInvitation() {
  return (
    <Frame code={`showGroupInvitation({
  from: person,
  onAccept: () => join(),
  onDecline: () => refuse(),
  onDismiss: () => forget(),
})`}>
      <GroupInvitationDemo />
    </Frame>
  )
}

function ToastJoinRequest() {
  return (
    <Frame code={`showJoinRequest({
  from: person,
  onAccept: () => letIn(),
  onDecline: () => refuse(),
  onDismiss: () => forget(),
})`}>
      <JoinRequestDemo />
    </Frame>
  )
}

function CookieBannerFirstVisit() {
  return (
    <Frame code={`const banner = useRef<HTMLDivElement>(null)

// publishes the card's height (--consent-h) for the toaster alone: nothing else moves
useLayoutEffect(() => reserveSpace(banner.current, document.body), [])

<CookieBanner
  ref={banner}
  texts={BANNER_TEXTS[locale]}
  moreHref="/privacy#cookies"
  onAccept={() => consentStore.choose("accepted")}
  onRefuse={() => consentStore.choose("refused")}
  onSave={consentStore.choose}
/>`}>
      <CookieBannerDemo />
    </Frame>
  )
}

function CookieBannerCustomize() {
  return (
    <Frame code={`// the same card, opened on its choices: a visitor gets there with Customize
<CookieBanner
  texts={BANNER_TEXTS[locale]}
  moreHref="/privacy#cookies"
  preferences={{ analytics: false, marketing: false }} // what the visitor answered before, else off
  defaultView="preferences"
  onAccept={…}
  onRefuse={…}
  onSave={consentStore.choose}
/>`}>
      <CookieBannerDemo view="preferences" />
    </Frame>
  )
}

function CookieBannerReopened() {
  return (
    <Frame code={`<CookieBanner
  texts={BANNER_TEXTS[locale]}
  moreHref="/privacy#cookies"
  preferences={answerOf(consent)}
  onAccept={…}
  onRefuse={…}
  onSave={…}
  onClose={consentStore.dismiss}
/>`}>
      <CookieBannerDemo reopened />
    </Frame>
  )
}

/** A picture of a seat with a rank, a guest's and an account's that has not played the game ranked: what the cards say. */
const SEATS = seatsOf(
  [
    { seat: 0, name: "Marly", tag: "4821", avatarUrl: DEMO_AVATARS.marly, host: true, record: { rank: { tier: "Legend" }, wins: 52, gamesPlayed: 97 }, href: profilePath({ nickname: "Marly", tag: 4821 }, "seat") },
    { seat: 1, name: "Inès", tag: "3318", avatarUrl: DEMO_AVATARS.ines, record: null, href: profilePath({ nickname: "Inès", tag: 3318 }, "seat") },
    { seat: 2, name: "Tom", tag: null, avatarUrl: null, record: null },
  ],
  3,
)

function HoverCardAPlayersCard() {
  return (
    <Frame
      className="flex flex-wrap items-start gap-8"
      code={`<HoverCard>
  <HoverCardTrigger asChild><Avatar>…</Avatar></HoverCardTrigger>
  <HoverCardContent><UserCard player={player} /></HoverCardContent>
</HoverCard>

// A seat's picture does it: <SeatAvatar seat={seat} />`}
    >
      {SEATS.map((seat) => seat && <div key={seat.name} className="w-72 rounded-4xl glass p-5 shadow-float ring-1 ring-foreground/10"><UserCard player={seat} /></div>)}
      <div className="flex flex-col gap-3 text-sm text-muted-foreground">
        Rest the pointer on a picture:
        <span className="flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-(color:--cutout)">
          {SEATS.map((seat) => seat && <SeatAvatar key={seat.name} seat={seat} />)}
        </span>
      </div>
    </Frame>
  )
}

const SURVEY_CODE = `<SatisfactionSurvey
  texts={SURVEY_TEXTS[locale]}
  step={step}
  mark={mark}
  onMark={…}
  onSend={…}
  onClose={…}
/>`

function SatisfactionSurveyAsk() {
  return (
    <Frame code={SURVEY_CODE}>
      <SatisfactionSurveyDemo />
    </Frame>
  )
}

function SatisfactionSurveyComment() {
  return (
    <Frame code={SURVEY_CODE}>
      <SatisfactionSurveyDemo step="comment" mark={4} />
    </Frame>
  )
}

export const overlaysSpecimens: Specimens = {
  "dialog-default": DialogDefault,
  "bottom-sheet-default": BottomSheetDefault,
  "side-view-default": SideViewDefault,
  "dropdown-menu-rows": DropdownMenuRows,
  "popover-header-and-chips": PopoverHeaderAndChips,
  "hover-card-a-players-card": HoverCardAPlayersCard,
  "toast-kinds": ToastKinds,
  "toast-fixed": ToastFixed,
  "toast-friend-request-sent": ToastFriendRequestSent,
  "toast-friend-request-received": ToastFriendRequestReceived,
  "toast-game-invitation": ToastGameInvitation,
  "toast-group-invitation": ToastGroupInvitation,
  "toast-join-request": ToastJoinRequest,
  "cookie-banner-first-visit": CookieBannerFirstVisit,
  "cookie-banner-customize": CookieBannerCustomize,
  "cookie-banner-reopened": CookieBannerReopened,
  "satisfaction-survey-ask": SatisfactionSurveyAsk,
  "satisfaction-survey-comment": SatisfactionSurveyComment,
}
