"use client"

import * as React from "react"
import { ExternalLinkIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "../utils"

// A name of the credits of a game that leads somewhere else, a publisher's: the name with the icon of its website at the left of it, the two being one link that opens in a new tab. The icon is
// a plain `<img>` of an address of this site's own (the hub's catalog route finds it on the publisher's website, so that a visitor's browser never asks that website for anything) and it is decorative
// (`alt=""`): the name is what the link says. Its place, 16px, is kept from the first paint, so that the name does not move when the icon comes in. A site that has no icon, or an icon that cannot be
// had, leaves the name alone: the place is given up when the browser says the picture failed. The icon sits on the baseline of the name (so the link stands on the line of the text around it, which
// a centred icon would lift) and is lowered a little, to the middle of the letters. The server cannot know whether there is an icon, and an `error` that fires before the page is interactive
// would not be heard (a hole in front of the name that nothing fills), so the picture is only asked for once it is.
// A publisher whose logo the Studio has shows that instead of its website's icon (`logo`): the logo, 20px high and as wide as its shape asks (up to five times its height), straight on the page with
// no plate under it, so the Studio holds the version of each logo that reads on the dark platform (transparent, light where the publisher's own is black: docs/platform-sanity.md). Its place is kept
// from the first paint when its shape is known. After the name, a small slanted arrow (`ExternalLinkIcon`) says that the link opens another site in a new tab, the way the author's link of the footer does: it shows under
// the pointer and on the keyboard's focus, and always on a screen that cannot hover.

/** The height of a publisher's logo in the credits, in pixels, and the widest it is drawn, as a multiple of that height. */
const LOGO_HEIGHT = 20
const LOGO_MAX_RATIO = 5

const subscribe = () => () => {}

type CreditLinkProps = Omit<React.ComponentProps<"a">, "href" | "target" | "rel"> & {
  /** The address of the website, which the link opens in a new tab. */
  href: string
  /** The address of its icon, on this site. Without it, or when it cannot be had, the name stands alone. */
  icon?: string
  /** The address of the publisher's logo and its shape (width over height, null when not known), drawn in place of the icon. */
  logo?: { url: string; ratio: number | null }
}

/** A name that is a link to a website, with that website's icon before it. */
function CreditLink({ href, icon, logo, className, children, ...props }: CreditLinkProps) {
  const interactive = React.useSyncExternalStore(subscribe, () => true, () => false)
  const [broken, setBroken] = React.useState(false)
  return (
    <a
      data-slot="credit-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("group inline-flex items-baseline gap-2 text-foreground underline underline-offset-4", className)}
      {...props}
    >
      {logo && !broken && (
        <span
          aria-hidden="true"
          className="-my-1 inline-flex shrink-0 items-center self-center"
          style={logo.ratio ? { width: Math.round(LOGO_HEIGHT * Math.min(logo.ratio, LOGO_MAX_RATIO)) } : undefined}
        >
          {interactive && (
            // eslint-disable-next-line @next/next/no-img-element -- a small picture of the image CDN, sized by its address: next/image would resize it again
            <img src={logo.url} alt="" height={LOGO_HEIGHT} decoding="async" className={logo.ratio ? "block h-5 w-full object-contain" : "block h-5 w-auto max-w-24 object-contain"} onError={() => setBroken(true)} />
          )}
        </span>
      )}
      {!logo && icon && !broken && (
        <span aria-hidden="true" className="relative top-0.5 size-4 shrink-0">
          {interactive && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={icon} alt="" width={16} height={16} decoding="async" className="block size-4 rounded-sm object-contain" onError={() => setBroken(true)} />
          )}
        </span>
      )}
      {children}
      <HugeiconsIcon
        icon={ExternalLinkIcon}
        strokeWidth={2}
        aria-hidden="true"
        data-slot="credit-link-arrow"
        className="-ml-1.5 size-3.5 shrink-0 self-center opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      />
    </a>
  )
}

export { CreditLink, type CreditLinkProps }
