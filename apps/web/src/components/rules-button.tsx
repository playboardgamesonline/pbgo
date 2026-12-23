"use client"

import { BookOpen01Icon, ExternalLinkIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { trackClient } from "@pbgo/analytics/client"
import { Badge } from "@pbgo/ui/platform/badge"
import { Button } from "@pbgo/ui/platform/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@pbgo/ui/platform/dropdown-menu"
import type { GameRulebook } from "@/lib/game-page"

// The rules of a game, as a picto beside the big buttons in the head of its page: an outline button as tall as they are, with a book and no text. A rulebook is a PDF in a language, on the publisher's site: with one, the button is the link to it, and with several
// a press opens a small menu with a row for each language, the visitor's first (`rulebooks` of `lib/game-page.ts`). A rulebook opens in a new tab, which the arrow of a menu's row says. The picto is named "Rules" for a screen reader and for the pointer (`aria-label`, `title`).
// The language's code is a chip that a screen reader does not read (the link carries the `lang`, and the title is in that language: "Règles du jeu - Flip 7"). A game with no rulebook has no button at all. It is a client component for the menu alone.

export function RulesButton({ slug, rulebooks, label = "Rules", className }: { slug: string; rulebooks: readonly GameRulebook[]; label?: string; className?: string }) {
  const [only] = rulebooks
  if (!only) return null
  // A rulebook opens in another tab, and counts once, whichever language it is in
  const count = () => trackClient("rules_opened", { game: slug })

  const book = <HugeiconsIcon icon={BookOpen01Icon} strokeWidth={2} className="size-5" aria-hidden="true" />

  if (rulebooks.length === 1) {
    return (
      <Button variant="outline" size="icon-xl" className={className} asChild>
        <a href={only.href} target="_blank" rel="noopener noreferrer" lang={only.language} aria-label={label} title={label} onClick={count}>
          {book}
        </a>
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon-xl" className={className} aria-label={label} title={label}>
          {book}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto">
        {rulebooks.map(({ language, label, href }) => (
          <DropdownMenuItem key={language} asChild>
            <a href={href} target="_blank" rel="noopener noreferrer" lang={language} onClick={count}>
              <Badge variant="outline" aria-hidden="true" className="min-w-9">
                {language.toUpperCase()}
              </Badge>
              {label}
              <HugeiconsIcon icon={ExternalLinkIcon} strokeWidth={2} className="ml-auto text-muted-foreground" aria-hidden="true" />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
