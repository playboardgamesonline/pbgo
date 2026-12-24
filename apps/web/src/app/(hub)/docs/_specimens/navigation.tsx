// The live specimens of the navigation pages of the design docs (`docs/design`): one component for each piece the markdown shows, registered by name below. The words around them are the page's.

import type { Specimens } from "@pbgo/docs/markdown"
import { Avatar, AvatarFallback } from "@pbgo/ui/platform/avatar"
import { Button } from "@pbgo/ui/platform/button"
import { Logo } from "@pbgo/ui/platform/logo"
import { Navbar, NavbarBrand, NavbarEnd, NavbarSeparator, NavbarStart, NavbarTab, NavbarTabs } from "@pbgo/ui/platform/navbar"
import { FilterBarSpecimen } from "./filter-bar-specimen"
import { NavbarPlayground } from "./navbar-playground"
import { Frame } from "./text"

/** The left container of the two navbars below: the brand, then the tabs. On the home the brand is current, else the Games tab is. */
function Start({ home = false }: { home?: boolean }) {
  return (
    <NavbarStart>
      <NavbarBrand href="#navbar" aria-label="Home" current={home}>
        <Logo className="h-6" />
      </NavbarBrand>
      <NavbarTabs aria-label="Main">
        <NavbarTab href="#navbar" current={!home}>
          Games
        </NavbarTab>
        <NavbarTab href="#navbar">
          Tables
        </NavbarTab>
        <NavbarTab href="#navbar">
          Tournaments
        </NavbarTab>
        <NavbarSeparator />
        <NavbarTab href="#navbar">
          About
        </NavbarTab>
      </NavbarTabs>
    </NavbarStart>
  )
}

function LogoSizes() {
  return (
    <Frame className="flex flex-wrap items-end gap-8" code={`<Logo className="h-6" />
<Logo />
<Logo className="h-12" />
<Logo className="h-16 text-muted-foreground" />`}>
      <Logo className="h-6" />
      <Logo />
      <Logo className="h-12" />
      <Logo className="h-16 text-muted-foreground" />
    </Frame>
  )
}

function NavbarSignedOut() {
  return (
    <Frame className="overflow-hidden bg-card p-0" code={`<Navbar>
  <NavbarStart>
    <NavbarBrand href="/" aria-label="Home" current>
      <Logo className="h-6" />
    </NavbarBrand>
    <NavbarTabs aria-label="Main">
      <NavbarTab href="/games">Games</NavbarTab>
      <NavbarTab href="/tables">Tables</NavbarTab>
      <NavbarTab href="/tournaments">Tournaments</NavbarTab>
      <NavbarSeparator />
      <NavbarTab href="/about">About</NavbarTab>
    </NavbarTabs>
  </NavbarStart>
  <NavbarEnd>
    <Button variant="ghost" size="lg">Sign in</Button>
    <Button size="lg">{"Let's play"}</Button>
  </NavbarEnd>
</Navbar>

<Navbar className="fixed inset-x-0 top-0 z-40">…</Navbar>`}>
      <Navbar>
        <Start home />
        <NavbarEnd>
          <Button variant="ghost" size="lg">
            Sign in
          </Button>
          <Button size="lg">{"Let's play"}</Button>
        </NavbarEnd>
      </Navbar>
    </Frame>
  )
}

function NavbarSignedIn() {
  return (
    <Frame className="overflow-hidden bg-card p-0" code={`<NavbarEnd>
  <Avatar className="size-10">
    <AvatarFallback>AL</AvatarFallback>
  </Avatar>
</NavbarEnd>`}>
      <Navbar>
        <Start />
        <NavbarEnd>
          <Avatar className="size-10">
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
        </NavbarEnd>
      </Navbar>
    </Frame>
  )
}

function NavbarMoving() {
  return (
    <Frame className="overflow-hidden bg-card p-0" code={`const [current, setCurrent] = useState("home")

<Navbar>
  <NavbarStart>
    <NavbarBrand href="/" aria-label="Home" current={current === "home"}>
      <Logo className="h-6" />
    </NavbarBrand>
    <NavbarTabs aria-label="Main">
      <NavbarTab href="/games" current={current === "games"}>Games</NavbarTab>
      …
    </NavbarTabs>
  </NavbarStart>
</Navbar>`}>
      <NavbarPlayground />
    </Frame>
  )
}

function SearchFieldAndFilters() {
  return (
    <Frame code={`<FilterBar>
  <SearchField bare aria-label="Search" value={query} onValueChange={setQuery} clearLabel="Clear the search" />
  <FilterSegment icon={UserMultipleIcon} label="Players" any="Any" value={value} onClear={clear} clearLabel="Clear">
    {(close) => <FilterTiles label="Players" className="grid-cols-4" tiles={tiles} picked={picked} onToggle={toggle} />}
  </FilterSegment>
  <FilterMore label="More filters">
    {(close) => <FilterSection icon={HourglassIcon} label="Duration">…</FilterSection>}
  </FilterMore>
  <FilterSubmit onClick={search}>Search</FilterSubmit>
</FilterBar>`}>
      <FilterBarSpecimen />
    </Frame>
  )
}

export const navigationSpecimens: Specimens = {
  "logo-sizes": LogoSizes,
  "navbar-signed-out": NavbarSignedOut,
  "navbar-signed-in": NavbarSignedIn,
  "navbar-moving": NavbarMoving,
  "search-field-and-filters": SearchFieldAndFilters,
}
