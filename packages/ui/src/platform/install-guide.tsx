"use client"

import type { ReactNode } from "react"
import { MoreHorizontalIcon, MoreVerticalIcon, PlusSignSquareIcon, Download04Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { cn } from "../utils"

// The steps that install the platform's web app where the browser has no window of its own (Safari on an iPhone or a Mac, Chrome on Android before it offers one, any other browser), each with a small drawing of the
// browser's own control that it names, lit in the platform's primary colour: the visitor sees where to look before they read what to press. The drawings are made of the platform's tokens, not of screenshots, so that
// they stay true in every language and every theme. The words are the caller's (`apps/web/src/lib/i18n/install.ts`).

/** The control a step points at: the "•••" bar at the foot of Safari 26, its Share button, a row of a menu (Add to Home Screen, Add to Dock, Install), the "⋮" at the top of a browser, the File menu of a Mac, a window's confirm button. */
export type InstallArt =
  | { kind: "more-bottom" }
  | { kind: "share" }
  | { kind: "menu-row"; icon: "add-home" | "dock" | "install" }
  | { kind: "more-top"; dots: "vertical" | "horizontal" }
  | { kind: "menu-bar"; label: string }
  | { kind: "confirm"; label: string }

export type InstallStep = { art: InstallArt; text: ReactNode }

/** The app as it will sit on a home screen or in a Dock: its icon, with its name under it. */
export function InstallAppIcon({ src, name, className }: { src: string; name: string; className?: string }) {
  return (
    <div className={cn("flex w-16 shrink-0 flex-col items-center gap-1.5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a 180px PNG of our own route, no optimisation to gain */}
      <img src={src} alt="" width={56} height={56} className="size-14 rounded-2xl shadow-float ring-1 ring-foreground/15" />
      <span className="text-xs text-muted-foreground">{name}</span>
    </div>
  )
}

/** The numbered steps, each with its drawing at the start of its row. */
export function InstallSteps({ steps, className }: { steps: readonly InstallStep[]; className?: string }) {
  return (
    <ol className={cn("grid gap-2", className)}>
      {steps.map((step, index) => (
        <li key={index} className="flex items-center gap-3 rounded-2xl bg-muted/50 p-2 pe-3 ring-1 ring-foreground/5">
          <StepArt art={step.art} />
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-xs tabular-nums text-foreground">{index + 1}</span>
          <span className="min-w-0 text-pretty text-foreground">{step.text}</span>
        </li>
      ))}
    </ol>
  )
}

/** A line of text the drawing does not spell out */
const Line = ({ className }: { className?: string }) => <span aria-hidden="true" className={cn("block h-1 rounded-full bg-foreground/15", className)} />

/** The control a step names, lit, with a soft ring that breathes where motion is allowed */
function Lit({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground", className)}>
      <span aria-hidden="true" className="absolute -inset-1 rounded-[inherit] ring-2 ring-primary/40 motion-safe:animate-pulse" />
      {children}
    </span>
  )
}

const Icon = ({ icon, className }: { icon: IconSvgElement; className?: string }) => <HugeiconsIcon icon={icon} strokeWidth={2.5} aria-hidden="true" className={cn("size-3", className)} />

/** Safari's Share glyph: a box open at the top, an arrow coming out of it (no icon of the set draws it) */
const ShareGlyph = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d="M8 9H6.5A1.5 1.5 0 0 0 5 10.5v9A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 17.5 9H16" />
    <path d="M12 14V3M8.5 6.5 12 3l3.5 3.5" />
  </svg>
)

/** The Dock glyph of a Mac: a screen with the Dock's shelf at its foot */
const DockGlyph = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <path d="M7 16h10" />
  </svg>
)

/** The little screen of a step: a phone's or a browser's frame, 5.5 × 3.5 rem */
function StepArt({ art }: { art: InstallArt }) {
  return (
    <span aria-hidden="true" className="relative flex h-14 w-22 shrink-0 flex-col overflow-hidden rounded-xl bg-background ring-1 ring-foreground/10">
      <Art art={art} />
    </span>
  )
}

function Art({ art }: { art: InstallArt }) {
  switch (art.kind) {
    case "more-bottom":
      // Safari 26 on an iPhone: the address in a pill at the foot, the "•••" button beside it
      return (
        <span className="mt-auto flex items-center gap-1.5 p-2">
          <span className="flex h-5 flex-1 items-center rounded-full bg-foreground/10 px-1.5">
            <Line className="w-full" />
          </span>
          <Lit className="size-5">
            <Icon icon={MoreHorizontalIcon} />
          </Lit>
        </span>
      )
    case "share":
      // The toolbar of a phone's browser, its Share button in the middle
      return (
        <span className="mt-auto flex items-center justify-around px-2 pb-1.5">
          <Line className="w-2.5" />
          <Lit className="size-5">
            <ShareGlyph />
          </Lit>
          <Line className="w-2.5" />
        </span>
      )
    case "menu-row":
      // A menu, its row lit
      return (
        <span className="flex flex-1 flex-col justify-center gap-1 px-2.5">
          <Line className="mx-1 w-3/4" />
          <span className="flex items-center gap-1 rounded-md bg-primary/15 p-0.5 ring-1 ring-primary/50">
            <Lit className="size-4 rounded-md">{art.icon === "dock" ? <DockGlyph /> : <Icon icon={art.icon === "install" ? Download04Icon : PlusSignSquareIcon} />}</Lit>
            <Line className="flex-1 bg-primary/60" />
          </span>
          <Line className="mx-1 w-1/2" />
        </span>
      )
    case "more-top":
      // A browser's bar at the top, its menu button at the end
      return (
        <span className="flex items-center gap-1.5 p-2">
          <span className="flex h-5 flex-1 items-center rounded-full bg-foreground/10 px-1.5">
            <Line className="w-full" />
          </span>
          <Lit className="size-5">
            <Icon icon={art.dots === "vertical" ? MoreVerticalIcon : MoreHorizontalIcon} />
          </Lit>
        </span>
      )
    case "menu-bar":
      // The menu bar of a Mac, its File menu lit
      return (
        <span className="flex items-center gap-1 border-b border-foreground/10 px-2 py-1.5">
          <Line className="w-1.5" />
          <Lit className="h-4 rounded-md px-1.5 text-2xs">{art.label}</Lit>
          <Line className="w-2" />
          <Line className="w-2" />
        </span>
      )
    case "confirm":
      // A small window and its button
      return (
        <span className="flex flex-1 flex-col justify-center gap-1.5 px-2.5">
          <span className="flex items-center gap-1">
            <span className="size-3 shrink-0 rounded-sm bg-foreground/20" />
            <Line className="flex-1" />
          </span>
          <Lit className="h-4 self-end rounded-md px-1.5 text-2xs">{art.label}</Lit>
        </span>
      )
  }
}
