import { getImageProps } from "next/image"
import { Wordmark } from "@pbgo/ui/platform/wordmark"
import { FallingSnow } from "@/components/falling-snow"
import tall from "./auth/christmas-tall.webp"
import wide from "./auth/christmas-wide.webp"

/**
 * What is behind the sign-in, the sign-up and the first page of an account, on the page's black: the name of the brand as big letters across the width of the window, standing on the foot of the page and fading out before it (`Wordmark`,
 * the lettering of the footer of the other pages). It is decorative and takes no pointer.
 */
export function AuthBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10">
      <Wordmark />
    </div>
  )
}

/**
 * What takes its place during the holidays: a night where the snow falls (`FallingSnow`), with the fir of the season at its right. A tall picture for a window taller than wide, a wide one for the others, and only the one that shows is loaded. They are light already,
 * so they are served as they are: a second compression would draw bands in the sky. On a screen wider than the picture, the star keeps its place at the top and the snow of the foot is what goes.
 */
export function ChristmasNight() {
  const landscape = getImageProps({ src: wide, alt: "", unoptimized: true }).props
  const portrait = getImageProps({ src: tall, alt: "", unoptimized: true, loading: "eager", fetchPriority: "high" }).props
  return (
    <div data-full-bleed="" aria-hidden="true" className="pointer-events-none absolute inset-0 isolate -z-10 max-lg:mask-b-from-90% portrait:mask-b-from-90%">
      <picture>
        <source media="(orientation: landscape)" srcSet={landscape.src} />
        <img {...portrait} alt="" className="size-full object-cover object-right-bottom landscape:object-[100%_15%]" />
      </picture>
      <FallingSnow className="absolute inset-0 size-full text-foreground" />
    </div>
  )
}
