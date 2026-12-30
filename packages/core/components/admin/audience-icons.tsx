import type { ComponentProps } from "react"
import { AiSearchIcon, ComputerIcon, Facebook01Icon, Globe02Icon, InstagramIcon, Link04Icon, Mail01Icon, RedditIcon, Search01Icon, SmartPhone01Icon, Tablet01Icon, TelegramIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { BrandMark, type BrandName } from "@pbgo/ui/brands"

type Icon = ComponentProps<typeof HugeiconsIcon>["icon"]

const Mark = ({ icon }: { icon: Icon }) => <HugeiconsIcon icon={icon} strokeWidth={2} className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
const Brand = ({ brand }: { brand: BrandName }) => <BrandMark brand={brand} className="size-4" />

const DEVICES: Record<string, Icon> = { Desktop: ComputerIcon, Mobile: SmartPhone01Icon, Tablet: Tablet01Icon }
const SOURCES: Record<string, Icon> = { Direct: Link04Icon, Bing: Search01Icon, DuckDuckGo: Search01Icon, Ecosia: Search01Icon, Qwant: Search01Icon, Yahoo: Search01Icon, ChatGPT: AiSearchIcon, Claude: AiSearchIcon, Gemini: AiSearchIcon, Perplexity: AiSearchIcon, Instagram: InstagramIcon, Facebook: Facebook01Icon, Telegram: TelegramIcon, Reddit: RedditIcon }

/** The picture of a kind of device, as PostHog names it. */
export const DeviceIcon = ({ device }: { device: string }) => <Mark icon={DEVICES[device] ?? Globe02Icon} />

/** The picture of the site that sent somebody (`sourceOf`), a globe for a site that has none. */
export const SourceIcon = ({ source }: { source: string }) => (source === "Google" ? <Brand brand="google" /> : source === "Discord" ? <Brand brand="discord" /> : <Mark icon={SOURCES[source] ?? Globe02Icon} />)

/** The picture of a way into an account (`signInOf`). */
export const SignInIcon = ({ provider }: { provider: string }) => (provider === "google" || provider === "discord" || provider === "steam" ? <Brand brand={provider} /> : <Mark icon={Mail01Icon} />)
