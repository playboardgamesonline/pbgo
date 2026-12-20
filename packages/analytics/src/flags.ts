import type { AppEnv } from "./config"

/**
 * The feature flags of the site, each a flag of the PostHog project (Feature flags, by its key) that hides a feature until the owner turns it on there, with no deployment. A feature behind a flag reads it with `useFeatureFlag`
 * of `@pbgo/analytics/client`; the day it is out for everybody, the flag and its reads go.
 *
 * - `webAppInstall` (`web-app-install`): the offer to install the platform's web app, the call at the middle of the footer ("Add to Dock", "Add to Home Screen") and the row of the account menu, with the window of its steps.
 * - `mobileHome` (`mobile-home`): a member's hub on a phone (under `md`): the tab bar at the foot of the screen (`NavbarTabBar`) in place of the logo's menu, and the home with no card and no column, its play zone centred
 *   in the height (`HomePlay`, the owner's mock-ups of 20 Dec 2026).
 */
export const FEATURE_FLAGS = {
  webAppInstall: "web-app-install",
  mobileHome: "mobile-home",
} as const

export type FeatureFlag = keyof typeof FEATURE_FLAGS

/**
 * What a flag says before PostHog's answer counts, by deployment. On production PostHog decides (off until it answers, off when it cannot: a feature behind a flag never shows by default). In development and on a preview
 * deployment the flags are on, so that a feature can be worked on and shown before it is turned on for players; with no PostHog configured at all (a local clone with no key, the CI), the same.
 */
export function flagFallback(appEnv: AppEnv | null): boolean | "ask" {
  return appEnv === "production" ? "ask" : true
}
