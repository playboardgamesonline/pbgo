import { useId, type ComponentProps } from "react"
import { cn } from "../utils"

/**
 * A desert out of a western: a low sun behind the rocks, a cactus that wears a cowboy hat, and a tumbleweed that rolls by. It stands over the words of a list that has nobody in it yet (`EmptyMedia` of `Empty`), in the greys of the text (`currentColor`), so it needs no picture. The tumbleweed
 * rolls from one side to the other and rests out of sight between two passes; with less motion it lies still beside the cactus. Decorative: the words under it say what is missing.
 */
export function DesertScene({ className, ...props }: ComponentProps<"svg">) {
  const id = useId()
  return (
    <svg data-slot="desert-scene" viewBox="0 0 240 112" fill="none" aria-hidden="true" className={cn("h-auto w-60 max-w-full text-foreground", className)} {...props}>
      <defs>
        {/* The land has no edge: it fades out at both sides */}
        <linearGradient id={`${id}-fade`} x1="0" x2="240" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="white" stopOpacity="0" />
          <stop offset="0.22" stopColor="white" />
          <stop offset="0.78" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-sun`} x1="0" x2="0" y1="22" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.34" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.04" />
        </linearGradient>
        <mask id={`${id}-land`} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="112">
          <rect width="240" height="112" fill={`url(#${id}-fade)`} />
        </mask>
      </defs>

      <g mask={`url(#${id}-land)`}>
        <circle cx="146" cy="56" r="33" fill={`url(#${id}-sun)`} />
        {/* The rocks, the far ones first: flat tops and steep sides */}
        <g className="text-card">
          <path d="M18 94 L30 66 H36 L38 60 H62 L64 67 H70 L80 94 Z M150 94 L161 58 H166 L168 50 H190 L192 57 H198 L212 94 Z" fill="currentColor" />
        </g>
        <path d="M18 94 L30 66 H36 L38 60 H62 L64 67 H70 L80 94 Z M150 94 L161 58 H166 L168 50 H190 L192 57 H198 L212 94 Z" fill="currentColor" fillOpacity="0.16" />
        <path d="M168 50 L164 94 M179 50 V94 M190 50 L196 94 M45 60 L42 94 M56 60 L60 94" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1.5" />
        <path d="M0 94 H240" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" />
        <path d="M34 102 H52 M74 106 H80 M128 103 H150 M176 107 H186 M196 101 H202" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* The cactus, one arm higher than the other, and its hat, a little askew */}
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" opacity="0.62">
        <path d="M108 93 V42" strokeWidth="13" />
        <path d="M108 76 H94 Q90 76 90 72 V62 M108 68 H122 Q126 68 126 64 V50" strokeWidth="8" />
      </g>
      <g className="text-card" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.7">
        <path d="M105 52 V58 M111 56 V62 M105 68 V74 M111 78 V84 M105 84 V88" />
      </g>
      <g transform="rotate(-7 108 38)" fill="currentColor">
        <path d="M96 36 C96 26 98 17 103 17 C105.500 17 106.500 19 108 19 C109.500 19 110.500 17 113 17 C118 17 120 26 120 36 Z" />
        <path d="M85 31 C88 36 96 37 108 37 C120 37 128 36 131 31 C132 38 123 42 108 42 C93 42 84 38 85 31 Z" />
        <path d="M96.500 32 C103 34 113 34 119.500 32" className="text-card" stroke="currentColor" strokeWidth="2" fill="none" />
      </g>

      {/* The tumbleweed: it crosses, hops, and turns on itself, three movements on three groups */}
      <g mask={`url(#${id}-land)`}>
        <g className="motion-safe:animate-[tumbleweed-cross_9s_linear_infinite]">
          <g className="motion-safe:animate-[tumbleweed-hop_0.9s_ease-out_infinite_alternate]">
            <g transform="translate(160 84)">
              <g stroke="currentColor" strokeOpacity="0.8" strokeWidth="1.4" strokeLinecap="round" className="motion-safe:animate-[spin_1.8s_linear_infinite]">
                <circle r="9" strokeDasharray="13 3 7 2" />
                <path d="M-8 -3 C-3 -9 6 -6 7 2 M-6 6 C-9 -1 0 -8 6 -5 M-3 8 C5 8 9 0 2 -4 M-7 1 C-2 6 5 5 8 -1 M0 -9 C-5 -3 -4 4 1 9 M-4 -4 C0 0 3 1 5 6" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
}
