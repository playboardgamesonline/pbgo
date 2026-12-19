import * as React from "react"
import type { Tier } from "../ranks"

// The crests of the ranks, one picture a tier, which the owner drew and handed over as one SVG of the nine side by side (`RankEmblem` draws them). Each is its part of that file as it came, in its own box of 21 × 21 (the crests are 20 wide and the drop under each takes one more): the coordinates are the file's,
// so each box starts where its crest is in the row, the attributes are React's, the angular gradients are the `conic-gradient` of a `foreignObject` as the design tool exported them, and the colours of the fills and of the star are the tokens of the stylesheet (`--crest-*`, their values in
// `rank-crest-colours.ts`) instead of their values, a component naming no colour. The paths that the tool also exported as the placeholders of those gradients (no fill, so no paint) are left out. The ids of the masks, clips, filters and gradients are made unique for each crest drawn
// (`useId`), so that two crests of one tier on a page never borrow each other's, which a hidden one would break. The shadows keep the tinted black the tool wrote, a matrix of a filter and not a colour a token could carry.

/** The prefix of the ids of one drawn crest: React's id for it, with only the characters an id that `url(#…)` names may hold. */
function useCrestPrefix(): string {
  return `rank-crest-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
}

/** Apprentice's crest: a round medal of dark grey, lighter at its top, with a pale ring round it. */
function ApprenticeCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="7.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g filter={`url(#${p}-1)`}>
        <circle cx="18.0002" cy="18" r="9.3" fill={`url(#${p}-4)`} />
        <circle cx="18.0002" cy="18" r="8.5" strokeWidth="1.6" stroke="white" strokeOpacity="0.4" />
      </g>
      <g clipPath={`url(#${p}-2)`}>
        <g transform="matrix(0 0.003 -0.003 0 18 18)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(-0.003 0 0 -0.003 18 18)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-0`} maskUnits="userSpaceOnUse" x="14" y="14" width="8" height="8" fill="black">
        <rect fill="white" x="14" y="14" width="8" height="8" />
        <use xlinkHref={`#${p}-5`} />
      </mask>
      <path d="M16.7461 16.8926L15.1844 17.6976C14.9385 17.8243 14.9385 18.1757 15.1844 18.3024L16.7461 19.1074C16.809 19.1398 16.8602 19.191 16.8926 19.2539L17.6976 20.8156C17.8243 21.0615 18.1757 21.0615 18.3024 20.8156L19.1074 19.2539C19.1398 19.191 19.191 19.1398 19.2539 19.1074L20.8156 18.3024C21.0615 18.1757 21.0615 17.8243 20.8156 17.6976L19.2539 16.8926C19.191 16.8602 19.1398 16.809 19.1074 16.7461L18.3024 15.1844C18.1757 14.9385 17.8243 14.9385 17.6976 15.1844L16.8926 16.7461C16.8602 16.809 16.809 16.8602 16.7461 16.8926Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-0)`} />
      <defs>
        <filter id={`${p}-1`} x="8.7002" y="8.69995" width="18.6001" height="19.55" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="0.95" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.12 0 0 0 0 0.12 0 0 0 0 0.12 0 0 0 1 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_2001_143" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_2001_143" result="shape" />
        </filter>
        <clipPath id={`${p}-2`}>
          <path d="M17.6976 15.1844C17.8243 14.9385 18.1757 14.9385 18.3024 15.1844L19.1074 16.7461C19.1398 16.809 19.191 16.8602 19.2539 16.8926L20.8156 17.6976C21.0615 17.8243 21.0615 18.1757 20.8156 18.3024L19.2539 19.1074C19.191 19.1398 19.1398 19.191 19.1074 19.2539L18.3024 20.8156C18.1757 21.0615 17.8243 21.0615 17.6976 20.8156L16.8926 19.2539C16.8602 19.191 16.809 19.1398 16.7461 19.1074L15.1844 18.3024C14.9385 18.1757 14.9385 17.8243 15.1844 17.6976L16.7461 16.8926C16.809 16.8602 16.8602 16.809 16.8926 16.7461L17.6976 15.1844Z" />
        </clipPath>
        <clipPath id={`${p}-3`}>
          <path d="M17.6976 15.1844C17.8243 14.9385 18.1757 14.9385 18.3024 15.1844L19.1074 16.7461C19.1398 16.809 19.191 16.8602 19.2539 16.8926L20.8156 17.6976C21.0615 17.8243 21.0615 18.1757 20.8156 18.3024L19.2539 19.1074C19.191 19.1398 19.1398 19.191 19.1074 19.2539L18.3024 20.8156C18.1757 21.0615 17.8243 21.0615 17.6976 20.8156L16.8926 19.2539C16.8602 19.191 16.809 19.1398 16.7461 19.1074L15.1844 18.3024C14.9385 18.1757 14.9385 17.8243 15.1844 17.6976L16.7461 16.8926C16.809 16.8602 16.8602 16.809 16.8926 16.7461L17.6976 15.1844Z" />
        </clipPath>
        <linearGradient id={`${p}-4`} x1="18.0001" y1="31.0515" x2="18.0001" y2="8.93246" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-apprentice-bottom)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-apprentice-top)" }} />
        </linearGradient>
        <path id={`${p}-5`} d="M17.6976 15.1844C17.8243 14.9385 18.1757 14.9385 18.3024 15.1844L19.1074 16.7461C19.1398 16.809 19.191 16.8602 19.2539 16.8926L20.8156 17.6976C21.0615 17.8243 21.0615 18.1757 20.8156 18.3024L19.2539 19.1074C19.191 19.1398 19.1398 19.191 19.1074 19.2539L18.3024 20.8156C18.1757 21.0615 17.8243 21.0615 17.6976 20.8156L16.8926 19.2539C16.8602 19.191 16.809 19.1398 16.7461 19.1074L15.1844 18.3024C14.9385 18.1757 14.9385 17.8243 15.1844 17.6976L16.7461 16.8926C16.809 16.8602 16.8602 16.809 16.8926 16.7461L17.6976 15.1844Z" />
      </defs>
    </svg>
  )
}

/** Bronze's crest: a shield with a flat top and a round foot, bronze from its pale top to its dark foot. */
function BronzeCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="35.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g filter={`url(#${p}-2)`}>
        <use xlinkHref={`#${p}-6`} fill={`url(#${p}-5)`} />
        <mask id={`${p}-0`} fill="white">
          <use xlinkHref={`#${p}-6`} />
        </mask>
        <path d="M46 27C41.4667 27 37.5 23.3735 37.5 18.9V10.9C37.5 9.85066 38.3507 9 39.4 9L52.6 9C53.6493 9 54.5 9.85066 54.5 10.9V18.9C54.5 23.3735 50.5333 27 46 27Z" strokeWidth="3.2" stroke="white" strokeOpacity="0.4" mask={`url(#${p}-0)`} />
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(0 0.003 -0.003 0 46 17.5)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-4)`}>
        <g transform="matrix(-0.003 0 0 -0.003 46 17.5)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-1`} maskUnits="userSpaceOnUse" x="42" y="13.5" width="8" height="8" fill="black">
        <rect fill="white" x="42" y="13.5" width="8" height="8" />
        <use xlinkHref={`#${p}-7`} />
      </mask>
      <path d="M44.7461 16.3926L43.1844 17.1976C42.9385 17.3243 42.9385 17.6757 43.1844 17.8024L44.7461 18.6074C44.809 18.6398 44.8602 18.691 44.8926 18.7539L45.6976 20.3156C45.8243 20.5615 46.1757 20.5615 46.3024 20.3156L47.1074 18.7539C47.1398 18.691 47.191 18.6398 47.2539 18.6074L48.8156 17.8024C49.0615 17.6757 49.0615 17.3243 48.8156 17.1976L47.2539 16.3926C47.191 16.3602 47.1398 16.309 47.1074 16.2461L46.3024 14.6844C46.1757 14.4385 45.8243 14.4385 45.6976 14.6844L44.8926 16.2461C44.8602 16.309 44.809 16.3602 44.7461 16.3926Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-1)`} />
      <defs>
        <filter id={`${p}-2`} x="37.5" y="9" width="17" height="18.95" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="0.95" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.24 0 0 0 0 0.118652 0 0 0 0 0 0 0 0 1 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_2001_143" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_2001_143" result="shape" />
        </filter>
        <clipPath id={`${p}-3`}>
          <path d="M45.6976 14.6844C45.8243 14.4385 46.1757 14.4385 46.3024 14.6844L47.1074 16.2461C47.1398 16.309 47.191 16.3602 47.2539 16.3926L48.8156 17.1976C49.0615 17.3243 49.0615 17.6757 48.8156 17.8024L47.2539 18.6074C47.191 18.6398 47.1398 18.691 47.1074 18.7539L46.3024 20.3156C46.1757 20.5615 45.8243 20.5615 45.6976 20.3156L44.8926 18.7539C44.8602 18.691 44.809 18.6398 44.7461 18.6074L43.1844 17.8024C42.9385 17.6757 42.9385 17.3243 43.1844 17.1976L44.7461 16.3926C44.809 16.3602 44.8602 16.309 44.8926 16.2461L45.6976 14.6844Z" />
        </clipPath>
        <clipPath id={`${p}-4`}>
          <path d="M45.6976 14.6844C45.8243 14.4385 46.1757 14.4385 46.3024 14.6844L47.1074 16.2461C47.1398 16.309 47.191 16.3602 47.2539 16.3926L48.8156 17.1976C49.0615 17.3243 49.0615 17.6757 48.8156 17.8024L47.2539 18.6074C47.191 18.6398 47.1398 18.691 47.1074 18.7539L46.3024 20.3156C46.1757 20.5615 45.8243 20.5615 45.6976 20.3156L44.8926 18.7539C44.8602 18.691 44.809 18.6398 44.7461 18.6074L43.1844 17.8024C42.9385 17.6757 42.9385 17.3243 43.1844 17.1976L44.7461 16.3926C44.809 16.3602 44.8602 16.309 44.8926 16.2461L45.6976 14.6844Z" />
        </clipPath>
        <linearGradient id={`${p}-5`} x1="45.9999" y1="30.6306" x2="45.9999" y2="9.22501" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-bronze-bottom)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-bronze-top)" }} />
        </linearGradient>
        <path id={`${p}-6`} d="M37.5 10.9C37.5 9.85066 38.3507 9 39.4 9L52.6 9C53.6493 9 54.5 9.85066 54.5 10.9V18.9C54.5 23.3735 50.5333 27 46 27C41.4667 27 37.5 23.3735 37.5 18.9V10.9Z" />
        <path id={`${p}-7`} d="M45.6976 14.6844C45.8243 14.4385 46.1757 14.4385 46.3024 14.6844L47.1074 16.2461C47.1398 16.309 47.191 16.3602 47.2539 16.3926L48.8156 17.1976C49.0615 17.3243 49.0615 17.6757 48.8156 17.8024L47.2539 18.6074C47.191 18.6398 47.1398 18.691 47.1074 18.7539L46.3024 20.3156C46.1757 20.5615 45.8243 20.5615 45.6976 20.3156L44.8926 18.7539C44.8602 18.691 44.809 18.6398 44.7461 18.6074L43.1844 17.8024C42.9385 17.6757 42.9385 17.3243 43.1844 17.1976L44.7461 16.3926C44.809 16.3602 44.8602 16.309 44.8926 16.2461L45.6976 14.6844Z" />
      </defs>
    </svg>
  )
}

/** Silver's crest: a square stood on its corner, silver from its pale top to its blue-grey foot. */
function SilverCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="63.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g filter={`url(#${p}-2)`}>
        <use xlinkHref={`#${p}-6`} fill={`url(#${p}-5)`} />
        <mask id={`${p}-0`} fill="white">
          <use xlinkHref={`#${p}-6`} />
        </mask>
        <path d="M82.9359 15.431L76.569 9.06412C75.1502 7.64529 72.8498 7.64529 71.431 9.06412L65.0641 15.431C63.6453 16.8498 63.6453 19.1502 65.0641 20.569L71.431 26.9359C72.8498 28.3547 75.1502 28.3547 76.569 26.9359L82.9359 20.569C84.3547 19.1502 84.3547 16.8498 82.9359 15.431Z" strokeWidth="3.2" stroke="white" strokeOpacity="0.4" mask={`url(#${p}-0)`} />
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(0 0.003 -0.003 0 74 18.2)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-4)`}>
        <g transform="matrix(-0.003 0 0 -0.003 74 18.2)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-1`} maskUnits="userSpaceOnUse" x="70" y="14.2" width="8" height="8" fill="black">
        <rect fill="white" x="70" y="14.2" width="8" height="8" />
        <use xlinkHref={`#${p}-7`} />
      </mask>
      <path d="M72.7461 17.0926L71.1844 17.8975C70.9385 18.0242 70.9385 18.3757 71.1844 18.5024L72.7461 19.3073C72.809 19.3397 72.8602 19.391 72.8926 19.4539L73.6976 21.0156C73.8243 21.2614 74.1757 21.2614 74.3024 21.0156L75.1074 19.4539C75.1398 19.391 75.191 19.3397 75.2539 19.3073L76.8156 18.5024C77.0615 18.3757 77.0615 18.0242 76.8156 17.8975L75.2539 17.0926C75.191 17.0602 75.1398 17.0089 75.1074 16.946L74.3024 15.3843C74.1757 15.1385 73.8243 15.1385 73.6976 15.3843L72.8926 16.946C72.8602 17.0089 72.809 17.0602 72.7461 17.0926Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-1)`} />
      <defs>
        <filter id={`${p}-2`} x="64" y="8" width="20" height="21" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="1" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.117138 0 0 0 0 0.176258 0 0 0 0 0.202862 0 0 0 1 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_2001_143" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_2001_143" result="shape" />
        </filter>
        <clipPath id={`${p}-3`}>
          <path d="M73.6976 15.3843C73.8243 15.1385 74.1757 15.1385 74.3024 15.3843L75.1074 16.946C75.1398 17.0089 75.191 17.0602 75.2539 17.0926L76.8156 17.8975C77.0615 18.0242 77.0615 18.3757 76.8156 18.5024L75.2539 19.3073C75.191 19.3397 75.1398 19.391 75.1074 19.4539L74.3024 21.0156C74.1757 21.2614 73.8243 21.2614 73.6976 21.0156L72.8926 19.4539C72.8602 19.391 72.809 19.3397 72.7461 19.3073L71.1844 18.5024C70.9385 18.3757 70.9385 18.0242 71.1844 17.8975L72.7461 17.0926C72.809 17.0602 72.8602 17.0089 72.8926 16.946L73.6976 15.3843Z" />
        </clipPath>
        <clipPath id={`${p}-4`}>
          <path d="M73.6976 15.3843C73.8243 15.1385 74.1757 15.1385 74.3024 15.3843L75.1074 16.946C75.1398 17.0089 75.191 17.0602 75.2539 17.0926L76.8156 17.8975C77.0615 18.0242 77.0615 18.3757 76.8156 18.5024L75.2539 19.3073C75.191 19.3397 75.1398 19.391 75.1074 19.4539L74.3024 21.0156C74.1757 21.2614 73.8243 21.2614 73.6976 21.0156L72.8926 19.4539C72.8602 19.391 72.809 19.3397 72.7461 19.3073L71.1844 18.5024C70.9385 18.3757 70.9385 18.0242 71.1844 17.8975L72.7461 17.0926C72.809 17.0602 72.8602 17.0089 72.8926 16.946L73.6976 15.3843Z" />
        </clipPath>
        <linearGradient id={`${p}-5`} x1="74" y1="29.5049" x2="74" y2="6.49514" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-silver-bottom)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-silver-top)" }} />
        </linearGradient>
        <path id={`${p}-6`} d="M76.569 26.9359C75.1502 28.3547 72.8498 28.3547 71.431 26.9359L65.0641 20.569C63.6453 19.1502 63.6453 16.8498 65.0641 15.431L71.431 9.06412C72.8498 7.64529 75.1502 7.64529 76.569 9.06412L82.9359 15.431C84.3547 16.8498 84.3547 19.1502 82.9359 20.569L76.569 26.9359Z" />
        <path id={`${p}-7`} d="M73.6976 15.3843C73.8243 15.1385 74.1757 15.1385 74.3024 15.3843L75.1074 16.946C75.1398 17.0089 75.191 17.0602 75.2539 17.0926L76.8156 17.8975C77.0615 18.0242 77.0615 18.3757 76.8156 18.5024L75.2539 19.3073C75.191 19.3397 75.1398 19.391 75.1074 19.4539L74.3024 21.0156C74.1757 21.2614 73.8243 21.2614 73.6976 21.0156L72.8926 19.4539C72.8602 19.391 72.809 19.3397 72.7461 19.3073L71.1844 18.5024C70.9385 18.3757 70.9385 18.0242 71.1844 17.8975L72.7461 17.0926C72.809 17.0602 72.8602 17.0089 72.8926 16.946L73.6976 15.3843Z" />
      </defs>
    </svg>
  )
}

/** Gold's crest: a pentagon on its point, gold from its cream top to its orange foot. */
function GoldCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="91.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g filter={`url(#${p}-2)`}>
        <use xlinkHref={`#${p}-6`} fill={`url(#${p}-5)`} />
        <mask id={`${p}-0`} fill="white">
          <use xlinkHref={`#${p}-6`} />
        </mask>
        <path d="M111.326 18.2475L109.053 11.0291C108.578 9.52105 107.216 8.5 105.678 8.5H98.3215C96.7845 8.5 95.4223 9.52105 94.9473 11.0291L92.6739 18.2475C92.1989 19.7556 92.7192 21.4077 93.9627 22.3398L99.9146 26.801C101.158 27.733 102.842 27.733 104.085 26.801L110.037 22.3398C111.281 21.4077 111.801 19.7556 111.326 18.2475Z" strokeWidth="3.2" stroke="white" strokeOpacity="0.4" mask={`url(#${p}-0)`} />
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(0 0.003 -0.003 0 102 17.8)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-4)`}>
        <g transform="matrix(-0.003 0 0 -0.003 102 17.8)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-1`} maskUnits="userSpaceOnUse" x="98" y="13.8" width="8" height="8" fill="black">
        <rect fill="white" x="98" y="13.8" width="8" height="8" />
        <use xlinkHref={`#${p}-7`} />
      </mask>
      <path d="M100.746 16.6927L99.1844 17.4976C98.9385 17.6243 98.9385 17.9758 99.1844 18.1025L100.746 18.9074C100.809 18.9398 100.86 18.9911 100.893 19.054L101.698 20.6157C101.824 20.8615 102.176 20.8615 102.302 20.6157L103.107 19.054C103.14 18.9911 103.191 18.9398 103.254 18.9074L104.816 18.1025C105.061 17.9758 105.061 17.6243 104.816 17.4976L103.254 16.6927C103.191 16.6603 103.14 16.609 103.107 16.5461L102.302 14.9844C102.176 14.7386 101.824 14.7386 101.698 14.9844L100.893 16.5461C100.86 16.609 100.809 16.6603 100.746 16.6927Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-1)`} />
      <defs>
        <filter id={`${p}-2`} x="92.5" y="8.5" width="19" height="20" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="1" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.300741 0 0 0 0 0.171852 0 0 0 0 0.0192593 0 0 0 1 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_2001_143" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_2001_143" result="shape" />
        </filter>
        <clipPath id={`${p}-3`}>
          <path d="M101.698 14.9844C101.824 14.7386 102.176 14.7386 102.302 14.9844L103.107 16.5461C103.14 16.609 103.191 16.6603 103.254 16.6927L104.816 17.4976C105.061 17.6243 105.061 17.9758 104.816 18.1025L103.254 18.9074C103.191 18.9398 103.14 18.9911 103.107 19.054L102.302 20.6157C102.176 20.8615 101.824 20.8615 101.698 20.6157L100.893 19.054C100.86 18.9911 100.809 18.9398 100.746 18.9074L99.1844 18.1025C98.9385 17.9758 98.9385 17.6243 99.1844 17.4976L100.746 16.6927C100.809 16.6603 100.86 16.609 100.893 16.5461L101.698 14.9844Z" />
        </clipPath>
        <clipPath id={`${p}-4`}>
          <path d="M101.698 14.9844C101.824 14.7386 102.176 14.7386 102.302 14.9844L103.107 16.5461C103.14 16.609 103.191 16.6603 103.254 16.6927L104.816 17.4976C105.061 17.6243 105.061 17.9758 104.816 18.1025L103.254 18.9074C103.191 18.9398 103.14 18.9911 103.107 19.054L102.302 20.6157C102.176 20.8615 101.824 20.8615 101.698 20.6157L100.893 19.054C100.86 18.9911 100.809 18.9398 100.746 18.9074L99.1844 18.1025C98.9385 17.9758 98.9385 17.6243 99.1844 17.4976L100.746 16.6927C100.809 16.6603 100.86 16.609 100.893 16.5461L101.698 14.9844Z" />
        </clipPath>
        <linearGradient id={`${p}-5`} x1="102" y1="28.364" x2="102" y2="6.40287" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-gold-bottom)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-gold-top)" }} />
        </linearGradient>
        <path id={`${p}-6`} d="M104.085 26.801C102.842 27.733 101.158 27.733 99.9146 26.801L93.9627 22.3398C92.7192 21.4077 92.1989 19.7556 92.6739 18.2475L94.9473 11.0291C95.4223 9.52105 96.7845 8.5 98.3215 8.5H105.678C107.216 8.5 108.578 9.52105 109.053 11.0291L111.326 18.2475C111.801 19.7556 111.281 21.4077 110.037 22.3398L104.085 26.801Z" />
        <path id={`${p}-7`} d="M101.698 14.9844C101.824 14.7386 102.176 14.7386 102.302 14.9844L103.107 16.5461C103.14 16.609 103.191 16.6603 103.254 16.6927L104.816 17.4976C105.061 17.6243 105.061 17.9758 104.816 18.1025L103.254 18.9074C103.191 18.9398 103.14 18.9911 103.107 19.054L102.302 20.6157C102.176 20.8615 101.824 20.8615 101.698 20.6157L100.893 19.054C100.86 18.9911 100.809 18.9398 100.746 18.9074L99.1844 18.1025C98.9385 17.9758 98.9385 17.6243 99.1844 17.4976L100.746 16.6927C100.809 16.6603 100.86 16.609 100.893 16.5461L101.698 14.9844Z" />
      </defs>
    </svg>
  )
}

/** Platinum's crest: a hexagon, turquoise from its light top to its deep foot. */
function PlatinumCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="119.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g filter={`url(#${p}-2)`}>
        <use xlinkHref={`#${p}-6`} fill={`url(#${p}-5)`} />
        <mask id={`${p}-0`} fill="white">
          <use xlinkHref={`#${p}-6`} />
        </mask>
        <path d="M139 21.2427V14.7573C139 13.5017 138.34 12.3414 137.268 11.7136L131.732 8.47086C130.66 7.84305 129.34 7.84305 128.268 8.47086L122.732 11.7136C121.66 12.3414 121 13.5017 121 14.7573V21.2427C121 22.4984 121.66 23.6586 122.732 24.2864L128.268 27.5291C129.34 28.157 130.66 28.157 131.732 27.5291L137.268 24.2864C138.34 23.6586 139 22.4984 139 21.2427Z" strokeWidth="3.2" stroke="white" strokeOpacity="0.4" mask={`url(#${p}-0)`} />
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(0 0.003 -0.003 0 130 18.2)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-4)`}>
        <g transform="matrix(-0.003 0 0 -0.003 130 18.2)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-1`} maskUnits="userSpaceOnUse" x="126" y="14.2" width="8" height="8" fill="black">
        <rect fill="white" x="126" y="14.2" width="8" height="8" />
        <use xlinkHref={`#${p}-7`} />
      </mask>
      <path d="M128.746 17.0926L127.184 17.8975C126.939 18.0242 126.939 18.3757 127.184 18.5024L128.746 19.3073C128.809 19.3397 128.86 19.391 128.893 19.4539L129.698 21.0156C129.824 21.2614 130.176 21.2614 130.302 21.0156L131.107 19.4539C131.14 19.391 131.191 19.3397 131.254 19.3073L132.816 18.5024C133.061 18.3757 133.061 18.0242 132.816 17.8975L131.254 17.0926C131.191 17.0602 131.14 17.0089 131.107 16.946L130.302 15.3843C130.176 15.1385 129.824 15.1385 129.698 15.3843L128.893 16.946C128.86 17.0089 128.809 17.0602 128.746 17.0926Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-1)`} />
      <defs>
        <filter id={`${p}-2`} x="121" y="8" width="18" height="21" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="1" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.0201802 0 0 0 0 0.29982 0 0 0 0 0.29982 0 0 0 1 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_2001_143" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_2001_143" result="shape" />
        </filter>
        <clipPath id={`${p}-3`}>
          <path d="M129.698 15.3843C129.824 15.1385 130.176 15.1385 130.302 15.3843L131.107 16.946C131.14 17.0089 131.191 17.0602 131.254 17.0926L132.816 17.8975C133.061 18.0242 133.061 18.3757 132.816 18.5024L131.254 19.3073C131.191 19.3397 131.14 19.391 131.107 19.4539L130.302 21.0156C130.176 21.2614 129.824 21.2614 129.698 21.0156L128.893 19.4539C128.86 19.391 128.809 19.3397 128.746 19.3073L127.184 18.5024C126.939 18.3757 126.939 18.0242 127.184 17.8975L128.746 17.0926C128.809 17.0602 128.86 17.0089 128.893 16.946L129.698 15.3843Z" />
        </clipPath>
        <clipPath id={`${p}-4`}>
          <path d="M129.698 15.3843C129.824 15.1385 130.176 15.1385 130.302 15.3843L131.107 16.946C131.14 17.0089 131.191 17.0602 131.254 17.0926L132.816 17.8975C133.061 18.0242 133.061 18.3757 132.816 18.5024L131.254 19.3073C131.191 19.3397 131.14 19.391 131.107 19.4539L130.302 21.0156C130.176 21.2614 129.824 21.2614 129.698 21.0156L128.893 19.4539C128.86 19.391 128.809 19.3397 128.746 19.3073L127.184 18.5024C126.939 18.3757 126.939 18.0242 127.184 17.8975L128.746 17.0926C128.809 17.0602 128.86 17.0089 128.893 16.946L129.698 15.3843Z" />
        </clipPath>
        <linearGradient id={`${p}-5`} x1="130" y1="28.5437" x2="130" y2="7.45628" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-platinum-bottom)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-platinum-top)" }} />
        </linearGradient>
        <path id={`${p}-6`} d="M131.732 27.5291C130.66 28.157 129.34 28.157 128.268 27.5291L122.732 24.2864C121.66 23.6586 121 22.4984 121 21.2427V14.7573C121 13.5017 121.66 12.3414 122.732 11.7136L128.268 8.47086C129.34 7.84305 130.66 7.84305 131.732 8.47086L137.268 11.7136C138.34 12.3414 139 13.5017 139 14.7573V21.2427C139 22.4984 138.34 23.6586 137.268 24.2864L131.732 27.5291Z" />
        <path id={`${p}-7`} d="M129.698 15.3843C129.824 15.1385 130.176 15.1385 130.302 15.3843L131.107 16.946C131.14 17.0089 131.191 17.0602 131.254 17.0926L132.816 17.8975C133.061 18.0242 133.061 18.3757 132.816 18.5024L131.254 19.3073C131.191 19.3397 131.14 19.391 131.107 19.4539L130.302 21.0156C130.176 21.2614 129.824 21.2614 129.698 21.0156L128.893 19.4539C128.86 19.391 128.809 19.3397 128.746 19.3073L127.184 18.5024C126.939 18.3757 126.939 18.0242 127.184 17.8975L128.746 17.0926C128.809 17.0602 128.86 17.0089 128.893 16.946L129.698 15.3843Z" />
      </defs>
    </svg>
  )
}

/** Diamond's crest: a heptagon, blue from its pale top to its deep foot. */
function DiamondCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="147.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g filter={`url(#${p}-2)`}>
        <use xlinkHref={`#${p}-6`} fill={`url(#${p}-5)`} />
        <mask id={`${p}-0`} fill="white">
          <use xlinkHref={`#${p}-6`} />
        </mask>
        <path d="M149.588 14.5157L148.798 18.0338C148.587 18.9709 148.482 19.4394 148.502 19.8991C148.52 20.3064 148.61 20.707 148.768 21.0818C148.946 21.505 149.241 21.8807 149.83 22.6322L152.044 25.4535C152.634 26.205 152.928 26.5807 153.295 26.8512C153.619 27.0908 153.983 27.2691 154.37 27.3776C154.806 27.5 155.279 27.5 156.225 27.5H159.775C160.721 27.5 161.194 27.5 161.63 27.3776C162.017 27.2691 162.381 27.0908 162.705 26.8512C163.072 26.5807 163.366 26.205 163.956 25.4535L166.17 22.6322C166.759 21.8807 167.054 21.505 167.232 21.0818C167.39 20.707 167.48 20.3064 167.498 19.8991C167.518 19.4394 167.413 18.9709 167.202 18.0338L166.412 14.5157C166.202 13.5786 166.097 13.1101 165.882 12.7048C165.692 12.3458 165.44 12.0246 165.138 11.7563C164.797 11.4536 164.371 11.2451 163.519 10.828L160.32 9.26231C159.468 8.84528 159.042 8.63676 158.597 8.55459C158.202 8.4818 157.798 8.4818 157.403 8.55459C156.958 8.63676 156.532 8.84528 155.68 9.26231L152.481 10.828C151.629 11.2451 151.203 11.4536 150.862 11.7563C150.56 12.0246 150.308 12.3458 150.118 12.7048C149.903 13.1101 149.798 13.5786 149.588 14.5157Z" strokeWidth="3.2" stroke="white" strokeOpacity="0.4" mask={`url(#${p}-0)`} />
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(0 0.003 -0.003 0 158 18.2)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-4)`}>
        <g transform="matrix(-0.003 0 0 -0.003 158 18.2)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-1`} maskUnits="userSpaceOnUse" x="154" y="14.2" width="8" height="8" fill="black">
        <rect fill="white" x="154" y="14.2" width="8" height="8" />
        <use xlinkHref={`#${p}-7`} />
      </mask>
      <path d="M156.746 17.0926L155.184 17.8975C154.939 18.0242 154.939 18.3757 155.184 18.5024L156.746 19.3073C156.809 19.3397 156.86 19.391 156.893 19.4539L157.698 21.0156C157.824 21.2614 158.176 21.2614 158.302 21.0156L159.107 19.4539C159.14 19.391 159.191 19.3397 159.254 19.3073L160.816 18.5024C161.061 18.3757 161.061 18.0242 160.816 17.8975L159.254 17.0926C159.191 17.0602 159.14 17.0089 159.107 16.946L158.302 15.3843C158.176 15.1385 157.824 15.1385 157.698 15.3843L156.893 16.946C156.86 17.0089 156.809 17.0602 156.746 17.0926Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-1)`} />
      <defs>
        <filter id={`${p}-2`} x="148.5" y="8.5" width="19" height="20" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="1" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0.106667 0 0 0 0 0.32 0 0 0 1 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_2001_143" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_2001_143" result="shape" />
        </filter>
        <clipPath id={`${p}-3`}>
          <path d="M157.698 15.3843C157.824 15.1385 158.176 15.1385 158.302 15.3843L159.107 16.946C159.14 17.0089 159.191 17.0602 159.254 17.0926L160.816 17.8975C161.061 18.0242 161.061 18.3757 160.816 18.5024L159.254 19.3073C159.191 19.3397 159.14 19.391 159.107 19.4539L158.302 21.0156C158.176 21.2614 157.824 21.2614 157.698 21.0156L156.893 19.4539C156.86 19.391 156.809 19.3397 156.746 19.3073L155.184 18.5024C154.939 18.3757 154.939 18.0242 155.184 17.8975L156.746 17.0926C156.809 17.0602 156.86 17.0089 156.893 16.946L157.698 15.3843Z" />
        </clipPath>
        <clipPath id={`${p}-4`}>
          <path d="M157.698 15.3843C157.824 15.1385 158.176 15.1385 158.302 15.3843L159.107 16.946C159.14 17.0089 159.191 17.0602 159.254 17.0926L160.816 17.8975C161.061 18.0242 161.061 18.3757 160.816 18.5024L159.254 19.3073C159.191 19.3397 159.14 19.391 159.107 19.4539L158.302 21.0156C158.176 21.2614 157.824 21.2614 157.698 21.0156L156.893 19.4539C156.86 19.391 156.809 19.3397 156.746 19.3073L155.184 18.5024C154.939 18.3757 154.939 18.0242 155.184 17.8975L156.746 17.0926C156.809 17.0602 156.86 17.0089 156.893 16.946L157.698 15.3843Z" />
        </clipPath>
        <linearGradient id={`${p}-5`} x1="158" y1="8.12658" x2="158" y2="29.0916" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-diamond-top)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-diamond-bottom)" }} />
        </linearGradient>
        <path id={`${p}-6`} d="M155.68 9.26231C156.532 8.84528 156.958 8.63676 157.403 8.55459C157.798 8.4818 158.202 8.4818 158.597 8.55459C159.042 8.63676 159.468 8.84528 160.32 9.26231L163.519 10.828C164.371 11.2451 164.797 11.4536 165.138 11.7563C165.44 12.0246 165.692 12.3458 165.882 12.7048C166.097 13.1101 166.202 13.5786 166.412 14.5157L167.202 18.0338C167.413 18.9709 167.518 19.4394 167.498 19.8991C167.48 20.3064 167.39 20.707 167.232 21.0818C167.054 21.505 166.759 21.8807 166.17 22.6322L163.956 25.4535C163.366 26.205 163.072 26.5807 162.705 26.8512C162.381 27.0908 162.017 27.2691 161.63 27.3776C161.194 27.5 160.721 27.5 159.775 27.5H156.225C155.279 27.5 154.806 27.5 154.37 27.3776C153.983 27.2691 153.619 27.0908 153.295 26.8512C152.928 26.5807 152.634 26.205 152.044 25.4535L149.83 22.6322C149.241 21.8807 148.946 21.505 148.768 21.0818C148.61 20.707 148.52 20.3064 148.502 19.8991C148.482 19.4394 148.587 18.9709 148.798 18.0338L149.588 14.5157C149.798 13.5786 149.903 13.1101 150.118 12.7048C150.308 12.3458 150.56 12.0246 150.862 11.7563C151.203 11.4536 151.629 11.2451 152.481 10.828L155.68 9.26231Z" />
        <path id={`${p}-7`} d="M157.698 15.3843C157.824 15.1385 158.176 15.1385 158.302 15.3843L159.107 16.946C159.14 17.0089 159.191 17.0602 159.254 17.0926L160.816 17.8975C161.061 18.0242 161.061 18.3757 160.816 18.5024L159.254 19.3073C159.191 19.3397 159.14 19.391 159.107 19.4539L158.302 21.0156C158.176 21.2614 157.824 21.2614 157.698 21.0156L156.893 19.4539C156.86 19.391 156.809 19.3397 156.746 19.3073L155.184 18.5024C154.939 18.3757 154.939 18.0242 155.184 17.8975L156.746 17.0926C156.809 17.0602 156.86 17.0089 156.893 16.946L157.698 15.3843Z" />
      </defs>
    </svg>
  )
}

/** Master's crest: a shield with a notch at its top, pink from its pale top to its vivid foot. */
function MasterCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="175.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g filter={`url(#${p}-2)`}>
        <use xlinkHref={`#${p}-6`} fill={`url(#${p}-5)`} />
        <mask id={`${p}-0`} fill="white">
          <use xlinkHref={`#${p}-6`} />
        </mask>
        <path d="M184.162 10.673L183.637 10.4521C181.028 9.35362 179.724 8.80436 178.75 9.06335C177.901 9.28926 177.182 9.8838 176.773 10.6993C176.303 11.6342 176.502 12.0982 176.899 15.0264L177.461 19.165C177.568 19.9534 177.622 20.3477 177.757 20.7059C177.876 21.0236 178.043 21.3194 178.25 21.5826C178.483 21.8794 178.786 22.1184 179.391 22.5962L183.03 25.4695C184.095 26.3102 184.628 26.7306 185.213 26.8927C185.729 27.0357 186.271 27.0357 186.787 26.8927C187.372 26.7306 187.905 26.3102 188.97 25.4695L192.609 22.5962C193.214 22.1184 193.517 21.8794 193.75 21.5826C193.957 21.3194 194.124 21.0236 194.243 20.7059C194.378 20.3477 194.432 19.9534 194.539 19.165L195.101 15.0264C195.498 12.0982 195.697 11.6342 195.227 10.6993C194.818 9.8838 194.099 9.28926 193.25 9.06335C192.276 8.80436 190.972 9.35362 188.363 10.4521L187.838 10.673C187.159 10.959 186.82 11.1019 186.469 11.1585C186.158 11.2087 185.842 11.2087 185.531 11.1585C185.18 11.1019 184.841 10.959 184.162 10.673Z" strokeWidth="3.2" strokeLinejoin="round" stroke="white" strokeOpacity="0.4" mask={`url(#${p}-0)`} />
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(0 0.003 -0.003 0 186 18)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-4)`}>
        <g transform="matrix(-0.003 0 0 -0.003 186 18)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-1`} maskUnits="userSpaceOnUse" x="182" y="14" width="8" height="8" fill="black">
        <rect fill="white" x="182" y="14" width="8" height="8" />
        <use xlinkHref={`#${p}-7`} />
      </mask>
      <path d="M184.746 16.8926L183.184 17.6976C182.939 17.8243 182.939 18.1757 183.184 18.3024L184.746 19.1074C184.809 19.1398 184.86 19.191 184.893 19.2539L185.698 20.8156C185.824 21.0615 186.176 21.0615 186.302 20.8156L187.107 19.2539C187.14 19.191 187.191 19.1398 187.254 19.1074L188.816 18.3024C189.061 18.1757 189.061 17.8243 188.816 17.6976L187.254 16.8926C187.191 16.8602 187.14 16.809 187.107 16.7461L186.302 15.1844C186.176 14.9385 185.824 14.9385 185.698 15.1844L184.893 16.7461C184.86 16.809 184.809 16.8602 184.746 16.8926Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-1)`} />
      <defs>
        <filter id={`${p}-2`} x="176.5" y="9" width="19" height="19" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="1" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.32 0 0 0 0 0 0 0 0 0 0.213333 0 0 0 1 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_2001_143" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_2001_143" result="shape" />
        </filter>
        <clipPath id={`${p}-3`}>
          <path d="M185.698 15.1844C185.824 14.9385 186.176 14.9385 186.302 15.1844L187.107 16.7461C187.14 16.809 187.191 16.8602 187.254 16.8926L188.816 17.6976C189.061 17.8243 189.061 18.1757 188.816 18.3024L187.254 19.1074C187.191 19.1398 187.14 19.191 187.107 19.2539L186.302 20.8156C186.176 21.0615 185.824 21.0615 185.698 20.8156L184.893 19.2539C184.86 19.191 184.809 19.1398 184.746 19.1074L183.184 18.3024C182.939 18.1757 182.939 17.8243 183.184 17.6976L184.746 16.8926C184.809 16.8602 184.86 16.809 184.893 16.7461L185.698 15.1844Z" />
        </clipPath>
        <clipPath id={`${p}-4`}>
          <path d="M185.698 15.1844C185.824 14.9385 186.176 14.9385 186.302 15.1844L187.107 16.7461C187.14 16.809 187.191 16.8602 187.254 16.8926L188.816 17.6976C189.061 17.8243 189.061 18.1757 188.816 18.3024L187.254 19.1074C187.191 19.1398 187.14 19.191 187.107 19.2539L186.302 20.8156C186.176 21.0615 185.824 21.0615 185.698 20.8156L184.893 19.2539C184.86 19.191 184.809 19.1398 184.746 19.1074L183.184 18.3024C182.939 18.1757 182.939 17.8243 183.184 17.6976L184.746 16.8926C184.809 16.8602 184.86 16.809 184.893 16.7461L185.698 15.1844Z" />
        </clipPath>
        <linearGradient id={`${p}-5`} x1="186" y1="5.65704" x2="186" y2="30.0737" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-master-top)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-master-bottom)" }} />
        </linearGradient>
        <path id={`${p}-6`} d="M176.899 15.0264C176.502 12.0982 176.303 11.6342 176.773 10.6993C177.182 9.8838 177.901 9.28926 178.75 9.06335C179.724 8.80436 181.028 9.35362 183.637 10.4521L184.162 10.673C184.841 10.959 185.18 11.1019 185.531 11.1585C185.842 11.2087 186.158 11.2087 186.469 11.1585C186.82 11.1019 187.159 10.959 187.838 10.673L188.363 10.4521C190.972 9.35362 192.276 8.80436 193.25 9.06335C194.099 9.28926 194.818 9.8838 195.227 10.6993C195.697 11.6342 195.498 12.0982 195.101 15.0264L194.539 19.165C194.432 19.9534 194.378 20.3477 194.243 20.7059C194.124 21.0236 193.957 21.3194 193.75 21.5826C193.517 21.8794 193.214 22.1184 192.609 22.5962L188.97 25.4695C187.905 26.3102 187.372 26.7306 186.787 26.8927C186.271 27.0357 185.729 27.0357 185.213 26.8927C184.628 26.7306 184.095 26.3102 183.03 25.4695L179.391 22.5962C178.786 22.1184 178.483 21.8794 178.25 21.5826C178.043 21.3194 177.876 21.0236 177.757 20.7059C177.622 20.3477 177.568 19.9534 177.461 19.165L176.899 15.0264Z" />
        <path id={`${p}-7`} d="M185.698 15.1844C185.824 14.9385 186.176 14.9385 186.302 15.1844L187.107 16.7461C187.14 16.809 187.191 16.8602 187.254 16.8926L188.816 17.6976C189.061 17.8243 189.061 18.1757 188.816 18.3024L187.254 19.1074C187.191 19.1398 187.14 19.191 187.107 19.2539L186.302 20.8156C186.176 21.0615 185.824 21.0615 185.698 20.8156L184.893 19.2539C184.86 19.191 184.809 19.1398 184.746 19.1074L183.184 18.3024C182.939 18.1757 182.939 17.8243 183.184 17.6976L184.746 16.8926C184.809 16.8602 184.86 16.809 184.893 16.7461L185.698 15.1844Z" />
      </defs>
    </svg>
  )
}

/** Grandmaster's crest: the notched shield of Master, violet from its top to its foot. */
function GrandmasterCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="203.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g filter={`url(#${p}-2)`}>
        <use xlinkHref={`#${p}-6`} fill={`url(#${p}-5)`} />
        <mask id={`${p}-0`} fill="white">
          <use xlinkHref={`#${p}-6`} />
        </mask>
        <path d="M212.162 10.673L211.637 10.4521C209.028 9.35362 207.724 8.80436 206.75 9.06335C205.901 9.28926 205.182 9.8838 204.773 10.6993C204.303 11.6342 204.502 12.0983 204.899 15.0264L205.461 19.165C205.568 19.9535 205.622 20.3477 205.757 20.706C205.876 21.0236 206.043 21.3195 206.25 21.5826C206.483 21.8795 206.786 22.1184 207.391 22.5963L211.03 25.4695C212.095 26.3103 212.628 26.7307 213.213 26.8927C213.729 27.0358 214.271 27.0358 214.787 26.8927C215.372 26.7307 215.905 26.3103 216.97 25.4695L220.609 22.5963C221.214 22.1184 221.517 21.8795 221.75 21.5826C221.957 21.3195 222.124 21.0236 222.243 20.706C222.378 20.3477 222.432 19.9535 222.539 19.165L223.101 15.0264C223.498 12.0983 223.697 11.6342 223.227 10.6993C222.818 9.8838 222.099 9.28926 221.25 9.06335C220.276 8.80436 218.972 9.35362 216.363 10.4521L215.838 10.673C215.159 10.959 214.82 11.1019 214.469 11.1585C214.158 11.2087 213.842 11.2087 213.531 11.1585C213.18 11.1019 212.841 10.959 212.162 10.673Z" strokeWidth="3.2" strokeLinejoin="round" stroke="white" strokeOpacity="0.4" mask={`url(#${p}-0)`} />
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(0 0.003 -0.003 0 214 18)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-4)`}>
        <g transform="matrix(-0.003 0 0 -0.003 214 18)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-1`} maskUnits="userSpaceOnUse" x="210" y="14" width="8" height="8" fill="black">
        <rect fill="white" x="210" y="14" width="8" height="8" />
        <use xlinkHref={`#${p}-7`} />
      </mask>
      <path d="M212.746 16.8926L211.184 17.6976C210.939 17.8243 210.939 18.1757 211.184 18.3024L212.746 19.1074C212.809 19.1398 212.86 19.191 212.893 19.2539L213.698 20.8156C213.824 21.0615 214.176 21.0615 214.302 20.8156L215.107 19.2539C215.14 19.191 215.191 19.1398 215.254 19.1074L216.816 18.3024C217.061 18.1757 217.061 17.8243 216.816 17.6976L215.254 16.8926C215.191 16.8602 215.14 16.809 215.107 16.7461L214.302 15.1844C214.176 14.9385 213.824 14.9385 213.698 15.1844L212.893 16.7461C212.86 16.809 212.809 16.8602 212.746 16.8926Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-1)`} />
      <defs>
        <filter id={`${p}-2`} x="204.5" y="9" width="19" height="19" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="1" />
          <feComposite in2="hardAlpha" operator="out" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.106667 0 0 0 0 0 0 0 0 0 0.32 0 0 0 1 0" />
          <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_2001_143" />
          <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_2001_143" result="shape" />
        </filter>
        <clipPath id={`${p}-3`}>
          <path d="M213.698 15.1844C213.824 14.9385 214.176 14.9385 214.302 15.1844L215.107 16.7461C215.14 16.809 215.191 16.8602 215.254 16.8926L216.816 17.6976C217.061 17.8243 217.061 18.1757 216.816 18.3024L215.254 19.1074C215.191 19.1398 215.14 19.191 215.107 19.2539L214.302 20.8156C214.176 21.0615 213.824 21.0615 213.698 20.8156L212.893 19.2539C212.86 19.191 212.809 19.1398 212.746 19.1074L211.184 18.3024C210.939 18.1757 210.939 17.8243 211.184 17.6976L212.746 16.8926C212.809 16.8602 212.86 16.809 212.893 16.7461L213.698 15.1844Z" />
        </clipPath>
        <clipPath id={`${p}-4`}>
          <path d="M213.698 15.1844C213.824 14.9385 214.176 14.9385 214.302 15.1844L215.107 16.7461C215.14 16.809 215.191 16.8602 215.254 16.8926L216.816 17.6976C217.061 17.8243 217.061 18.1757 216.816 18.3024L215.254 19.1074C215.191 19.1398 215.14 19.191 215.107 19.2539L214.302 20.8156C214.176 21.0615 213.824 21.0615 213.698 20.8156L212.893 19.2539C212.86 19.191 212.809 19.1398 212.746 19.1074L211.184 18.3024C210.939 18.1757 210.939 17.8243 211.184 17.6976L212.746 16.8926C212.809 16.8602 212.86 16.809 212.893 16.7461L213.698 15.1844Z" />
        </clipPath>
        <linearGradient id={`${p}-5`} x1="214" y1="5.65704" x2="214" y2="30.0737" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-grandmaster-top)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-grandmaster-bottom)" }} />
        </linearGradient>
        <path id={`${p}-6`} d="M204.899 15.0264C204.502 12.0983 204.303 11.6342 204.773 10.6993C205.182 9.8838 205.901 9.28926 206.75 9.06335C207.724 8.80436 209.028 9.35362 211.637 10.4521L212.162 10.673C212.841 10.959 213.18 11.1019 213.531 11.1585C213.842 11.2087 214.158 11.2087 214.469 11.1585C214.82 11.1019 215.159 10.959 215.838 10.673L216.363 10.4521C218.972 9.35362 220.276 8.80436 221.25 9.06335C222.099 9.28926 222.818 9.8838 223.227 10.6993C223.697 11.6342 223.498 12.0983 223.101 15.0264L222.539 19.165C222.432 19.9535 222.378 20.3477 222.243 20.706C222.124 21.0236 221.957 21.3195 221.75 21.5826C221.517 21.8795 221.214 22.1184 220.609 22.5963L216.97 25.4695C215.905 26.3103 215.372 26.7307 214.787 26.8927C214.271 27.0358 213.729 27.0358 213.213 26.8927C212.628 26.7307 212.095 26.3103 211.03 25.4695L207.391 22.5963C206.786 22.1184 206.483 21.8795 206.25 21.5826C206.043 21.3195 205.876 21.0236 205.757 20.706C205.622 20.3477 205.568 19.9535 205.461 19.165L204.899 15.0264Z" />
        <path id={`${p}-7`} d="M213.698 15.1844C213.824 14.9385 214.176 14.9385 214.302 15.1844L215.107 16.7461C215.14 16.809 215.191 16.8602 215.254 16.8926L216.816 17.6976C217.061 17.8243 217.061 18.1757 216.816 18.3024L215.254 19.1074C215.191 19.1398 215.14 19.191 215.107 19.2539L214.302 20.8156C214.176 21.0615 213.824 21.0615 213.698 20.8156L212.893 19.2539C212.86 19.191 212.809 19.1398 212.746 19.1074L211.184 18.3024C210.939 18.1757 210.939 17.8243 211.184 17.6976L212.746 16.8926C212.809 16.8602 212.86 16.809 212.893 16.7461L213.698 15.1844Z" />
      </defs>
    </svg>
  )
}

/** Legend's crest: the four-pointed star itself, large, in a gradient of gold, green, cyan, white and pink from its top left to its foot, and the small star in it. */
function LegendCrest(props: React.ComponentProps<"svg">) {
  const p = useCrestPrefix()
  return (
    <svg width="21" height="21" viewBox="231.5 8 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <use xlinkHref={`#${p}-5`} fill={`url(#${p}-4)`} />
      <mask id={`${p}-0`} fill="white">
        <use xlinkHref={`#${p}-5`} />
      </mask>
      <path d="M237.981 14.4133L232.731 17.1105C232.007 17.4825 232.007 18.5175 232.731 18.8895L237.981 21.5867C238.167 21.6822 238.318 21.8334 238.413 22.0192L241.111 27.2689C241.483 27.9928 242.517 27.9928 242.889 27.2689L245.587 22.0192C245.682 21.8334 245.833 21.6822 246.019 21.5867L251.269 18.8895C251.993 18.5175 251.993 17.4825 251.269 17.1105L246.019 14.4133C245.833 14.3178 245.682 14.1666 245.587 13.9808L242.889 8.73114C242.517 8.00715 241.483 8.00715 241.111 8.73114L238.413 13.9808C238.318 14.1666 238.167 14.3178 237.981 14.4133Z" strokeWidth="3.2" stroke="white" strokeOpacity="0.4" mask={`url(#${p}-0)`} />
      <g clipPath={`url(#${p}-2)`}>
        <g transform="matrix(0 0.003 -0.003 0 242 18)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 1 }} />
          </foreignObject>
        </g>
      </g>
      <g clipPath={`url(#${p}-3)`}>
        <g transform="matrix(-0.003 0 0 -0.003 242 18)">
          <foreignObject x="-1333.33" y="-1333.33" width="2666.67" height="2666.67">
            <div style={{ background: "conic-gradient(from 90deg, var(--crest-star-light) 0deg, var(--crest-star-shade) 360deg)", height: "100%", width: "100%", opacity: 0.5 }} />
          </foreignObject>
        </g>
      </g>
      <mask id={`${p}-1`} maskUnits="userSpaceOnUse" x="238" y="14" width="8" height="8" fill="black">
        <rect fill="white" x="238" y="14" width="8" height="8" />
        <use xlinkHref={`#${p}-6`} />
      </mask>
      <path d="M240.746 16.8926L239.184 17.6976C238.939 17.8243 238.939 18.1757 239.184 18.3024L240.746 19.1074C240.809 19.1398 240.86 19.191 240.893 19.2539L241.698 20.8156C241.824 21.0615 242.176 21.0615 242.302 20.8156L243.107 19.2539C243.14 19.191 243.191 19.1398 243.254 19.1074L244.816 18.3024C245.061 18.1757 245.061 17.8243 244.816 17.6976L243.254 16.8926C243.191 16.8602 243.14 16.809 243.107 16.7461L242.302 15.1844C242.176 14.9385 241.824 14.9385 241.698 15.1844L240.893 16.7461C240.86 16.809 240.809 16.8602 240.746 16.8926Z" strokeWidth="2" stroke="black" strokeOpacity="0.16" mask={`url(#${p}-1)`} />
      <defs>
        <clipPath id={`${p}-2`}>
          <path d="M241.698 15.1844C241.824 14.9385 242.176 14.9385 242.302 15.1844L243.107 16.7461C243.14 16.809 243.191 16.8602 243.254 16.8926L244.816 17.6976C245.061 17.8243 245.061 18.1757 244.816 18.3024L243.254 19.1074C243.191 19.1398 243.14 19.191 243.107 19.2539L242.302 20.8156C242.176 21.0615 241.824 21.0615 241.698 20.8156L240.893 19.2539C240.86 19.191 240.809 19.1398 240.746 19.1074L239.184 18.3024C238.939 18.1757 238.939 17.8243 239.184 17.6976L240.746 16.8926C240.809 16.8602 240.86 16.809 240.893 16.7461L241.698 15.1844Z" />
        </clipPath>
        <clipPath id={`${p}-3`}>
          <path d="M241.698 15.1844C241.824 14.9385 242.176 14.9385 242.302 15.1844L243.107 16.7461C243.14 16.809 243.191 16.8602 243.254 16.8926L244.816 17.6976C245.061 17.8243 245.061 18.1757 244.816 18.3024L243.254 19.1074C243.191 19.1398 243.14 19.191 243.107 19.2539L242.302 20.8156C242.176 21.0615 241.824 21.0615 241.698 20.8156L240.893 19.2539C240.86 19.191 240.809 19.1398 240.746 19.1074L239.184 18.3024C238.939 18.1757 238.939 17.8243 239.184 17.6976L240.746 16.8926C240.809 16.8602 240.86 16.809 240.893 16.7461L241.698 15.1844Z" />
        </clipPath>
        <linearGradient id={`${p}-4`} x1="238.746" y1="5.87377" x2="246.057" y2="31.6022" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--crest-legend-1)" }} />
          <stop offset="0.192308" style={{ stopColor: "var(--crest-legend-2)" }} />
          <stop offset="0.399038" style={{ stopColor: "var(--crest-legend-3)" }} />
          <stop offset="0.692308" style={{ stopColor: "var(--crest-legend-4)" }} />
          <stop offset="1" style={{ stopColor: "var(--crest-legend-5)" }} />
        </linearGradient>
        <path id={`${p}-5`} d="M241.111 8.73114C241.483 8.00715 242.517 8.00715 242.889 8.73114L245.587 13.9808C245.682 14.1666 245.833 14.3178 246.019 14.4133L251.269 17.1105C251.993 17.4825 251.993 18.5175 251.269 18.8895L246.019 21.5867C245.833 21.6822 245.682 21.8334 245.587 22.0192L242.889 27.2689C242.517 27.9928 241.483 27.9928 241.111 27.2689L238.413 22.0192C238.318 21.8334 238.167 21.6822 237.981 21.5867L232.731 18.8895C232.007 18.5175 232.007 17.4825 232.731 17.1105L237.981 14.4133C238.167 14.3178 238.318 14.1666 238.413 13.9808L241.111 8.73114Z" />
        <path id={`${p}-6`} d="M241.698 15.1844C241.824 14.9385 242.176 14.9385 242.302 15.1844L243.107 16.7461C243.14 16.809 243.191 16.8602 243.254 16.8926L244.816 17.6976C245.061 17.8243 245.061 18.1757 244.816 18.3024L243.254 19.1074C243.191 19.1398 243.14 19.191 243.107 19.2539L242.302 20.8156C242.176 21.0615 241.824 21.0615 241.698 20.8156L240.893 19.2539C240.86 19.191 240.809 19.1398 240.746 19.1074L239.184 18.3024C238.939 18.1757 238.939 17.8243 239.184 17.6976L240.746 16.8926C240.809 16.8602 240.86 16.809 240.893 16.7461L241.698 15.1844Z" />
      </defs>
    </svg>
  )
}

/** The crest of each tier. */
const CRESTS: Record<Tier, (props: React.ComponentProps<"svg">) => React.JSX.Element> = {
  Apprentice: ApprenticeCrest,
  Bronze: BronzeCrest,
  Silver: SilverCrest,
  Gold: GoldCrest,
  Platinum: PlatinumCrest,
  Diamond: DiamondCrest,
  Master: MasterCrest,
  Grandmaster: GrandmasterCrest,
  Legend: LegendCrest,
}

export { CRESTS, ApprenticeCrest, BronzeCrest, SilverCrest, GoldCrest, PlatinumCrest, DiamondCrest, MasterCrest, GrandmasterCrest, LegendCrest }
