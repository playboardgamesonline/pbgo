import { getImageProps, type StaticImageData } from "next/image"
import { cn } from "@pbgo/ui/utils"
import { Wordmark } from "@pbgo/ui/platform/wordmark"
import { FallingSnow } from "@/components/falling-snow"
import tall from "./auth/christmas-tall.webp"
import tallBulbsA from "./auth/christmas-tall-bulbs-a.webp"
import tallBulbsB from "./auth/christmas-tall-bulbs-b.webp"
import tallStar from "./auth/christmas-tall-star.webp"
import wide from "./auth/christmas-wide.webp"
import wideBulbsA from "./auth/christmas-wide-bulbs-a.webp"
import wideBulbsB from "./auth/christmas-wide-bulbs-b.webp"
import wideStar from "./auth/christmas-wide-star.webp"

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

/** One picture over the whole night: the tall one for a window taller than wide, the wide one for the others, and only the one that shows is loaded. They are light already, so they are served as they are: a second compression would draw bands in the sky. */
function NightPicture({ tall, wide, first = false, className }: { tall: StaticImageData; wide: StaticImageData; first?: boolean; className?: string }) {
  const landscape = getImageProps({ src: wide, alt: "", unoptimized: true }).props
  const portrait = getImageProps({ src: tall, alt: "", unoptimized: true, loading: "eager", fetchPriority: first ? "high" : "low" }).props
  return (
    <picture>
      <source media="(orientation: landscape)" srcSet={landscape.src} />
      <img {...portrait} alt="" className={cn("absolute inset-0 size-full object-cover object-right-bottom landscape:object-[100%_15%]", className)} />
    </picture>
  )
}

/**
 * What takes its place during the holidays: a night where the snow falls (`FallingSnow`), with the fir of the season at its right, whose bulbs glow in turn, one of two on, the other dimming, and whose star twinkles. The lights are pictures of their own, light on black, laid over the fir with everything out (`screen`: black adds nothing),
 * so that only their opacity moves. On a screen wider than the picture, the star keeps its place at the top and the snow of the foot is what goes.
 */
export function ChristmasNight() {
  return (
    <div data-full-bleed="" aria-hidden="true" className="pointer-events-none absolute inset-0 isolate -z-10 max-xl:mask-b-from-90%">
      <NightPicture tall={tall} wide={wide} first />
      <NightPicture tall={tallBulbsA} wide={wideBulbsA} className="mix-blend-screen motion-safe:animate-[bulbs-glow_3.6s_ease-in-out_infinite]" />
      <NightPicture tall={tallBulbsB} wide={wideBulbsB} className="mix-blend-screen motion-safe:animate-[bulbs-glow_3.6s_ease-in-out_-1.8s_infinite]" />
      <NightPicture tall={tallStar} wide={wideStar} className="mix-blend-screen motion-safe:animate-[star-twinkle_5s_ease-in-out_infinite]" />
      <FallingSnow className="absolute inset-0 size-full text-foreground" />
    </div>
  )
}
