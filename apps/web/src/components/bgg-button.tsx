import { PoweredByBgg } from "@pbgo/ui/brands"

// BoardGameGeek, as a small link under the credits of a game's page: its "Powered by BGG" logo, which opens the game's page there in a new tab. The logo is BoardGameGeek's condition for the figures it gives the catalog (the complexity,
// the players, the duration and the age: PLT-78, `docs/platform-sanity.md`): it is shown, at a size that keeps its words legible, and links back. Its words name the link for a screen reader; the logo itself says nothing.

export function BggButton({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Powered by BGG"
      title="BoardGameGeek"
      className="rounded-lg opacity-70 outline-none transition-opacity duration-fast hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/30"
    >
      <PoweredByBgg className="h-7" />
    </a>
  )
}
