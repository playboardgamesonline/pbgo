// The launch screens of the platform's web app on an iPhone and an iPad. Safari reads no `background_color` from the manifest: an app added to the home screen opens on a white screen unless the page names a picture of the exact size
// of the screen (`apple-touch-startup-image`, with a media query per screen and orientation). Each one is the page's black with the white mark in the middle (`/api/hub/app-splash/<width>x<height>`), so the app opens on black.
// Android and the desktop browsers paint the manifest's `background_color` instead, and every page paints its own black before its stylesheet (`PlatformDocument`).

/** The screens, in CSS pixels (portrait) and the device pixel ratio: every iPhone and iPad that runs a Safari able to install a web app. */
const SCREENS: readonly (readonly [width: number, height: number, ratio: number])[] = [
  // iPhone
  [440, 956, 3], // 16 Pro Max, 17 Pro Max
  [420, 912, 3], // Air
  [402, 874, 3], // 16 Pro, 17, 17 Pro
  [430, 932, 3], // 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  [393, 852, 3], // 14 Pro, 15, 15 Pro, 16
  [428, 926, 3], // 12 Pro Max, 13 Pro Max, 14 Plus
  [390, 844, 3], // 12, 13, 14, 16e
  [375, 812, 3], // X, XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 3], // XS Max, 11 Pro Max
  [414, 896, 2], // XR, 11
  [414, 736, 3], // 6s Plus to 8 Plus
  [375, 667, 2], // 6s to 8, SE (2nd and 3rd)
  [320, 568, 2], // SE (1st)
  // iPad
  [1032, 1376, 2], // Pro 13" (M4)
  [1024, 1366, 2], // Pro 12.9"
  [834, 1210, 2], // Pro 11" (M4)
  [834, 1194, 2], // Pro 11"
  [820, 1180, 2], // Air 10.9", 10th
  [834, 1112, 2], // Air 10.5"
  [810, 1080, 2], // 10.2"
  [768, 1024, 2], // mini 5, 9.7"
  [744, 1133, 2], // mini 6
]

type Launch = { url: string; media: string }

/** The size of a picture in device pixels, `1290x2796`: the segment of its address. */
export const APP_SPLASH_SIZES: readonly string[] = SCREENS.flatMap(([w, h, r]) => [`${w * r}x${h * r}`, `${h * r}x${w * r}`])

/** The pictures and their media queries, for `appleWebApp.startupImage` of a root layout's metadata. */
export const APP_STARTUP_IMAGES: Launch[] = SCREENS.flatMap(([w, h, r]) =>
  (["portrait", "landscape"] as const).map((orientation) => ({
    url: `/api/hub/app-splash/${orientation === "portrait" ? `${w * r}x${h * r}` : `${h * r}x${w * r}`}`,
    media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: ${orientation})`,
  })),
)
