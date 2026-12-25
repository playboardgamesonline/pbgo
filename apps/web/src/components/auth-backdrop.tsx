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

/** A picture of the night: the tall one for a window taller than wide, the wide one for the others, and only the one that shows is loaded. They are light already, so they are served as they are: a second compression would draw bands in the sky. */
function NightPicture({ tall, wide, first = false, className }: { tall: StaticImageData; wide: StaticImageData; first?: boolean; className: string }) {
  const landscape = getImageProps({ src: wide, alt: "", unoptimized: true }).props
  const portrait = getImageProps({ src: tall, alt: "", unoptimized: true, loading: "eager", fetchPriority: first ? "high" : "low" }).props
  return (
    <picture>
      <source media="(orientation: landscape)" srcSet={landscape.src} />
      <img {...portrait} alt="" className={cn("absolute max-w-none", className)} />
    </picture>
  )
}

/** The boxes of the lights in the scene, as `scripts/visuals/lights.py` cut them: the bulbs of the fir and its star. */
const BULBS = "top-[82%] left-[69%] h-[13%] w-[22%] landscape:top-[36%] landscape:left-[74%] landscape:h-[43%] landscape:w-[18%]"
const STAR = "top-[72%] left-[61%] h-[19%] w-[38%] landscape:top-[14%] landscape:left-[72%] landscape:h-[36%] landscape:w-[21%]"

/**
 * What takes its place during the holidays: a night where the snow falls (`FallingSnow`), with the fir of the season at its right, whose bulbs glow in turn, one of two on, the other dimming, and whose star twinkles. The scene covers the window by its own size and not with `object-cover`, so that the lights, small pictures laid over it, keep their place on it; only
 * their opacity moves. On a screen wider than the scene, the star keeps its place at the top and the snow of the foot is what goes.
 */
export function ChristmasNight() {
  return (
    <div data-full-bleed="" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden max-xl:mask-b-from-90%">
      <div className="@container-[size] absolute inset-0">
        <div className="absolute right-0 bottom-0 aspect-1170/2532 w-[max(100cqw,calc(100cqh*1170/2532))] landscape:top-[15%] landscape:bottom-auto landscape:aspect-8/5 landscape:w-[max(100cqw,160cqh)] landscape:-translate-y-[15%]">
          <NightPicture tall={tall} wide={wide} first className="inset-0 size-full" />
          <NightPicture tall={tallBulbsA} wide={wideBulbsA} className={cn(BULBS, "motion-safe:animate-[bulbs-glow_3.6s_ease-in-out_infinite]")} />
          <NightPicture tall={tallBulbsB} wide={wideBulbsB} className={cn(BULBS, "motion-safe:animate-[bulbs-glow_3.6s_ease-in-out_-1.8s_infinite]")} />
          <NightPicture tall={tallStar} wide={wideStar} className={cn(STAR, "motion-safe:animate-[star-twinkle_5s_ease-in-out_infinite]")} />
        </div>
      </div>
      <FallingSnow className="absolute inset-0 size-full text-foreground" />
    </div>
  )
}
