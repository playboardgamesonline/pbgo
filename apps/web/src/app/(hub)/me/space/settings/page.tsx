import { redirect } from "next/navigation"
import { SETTINGS_PATH } from "@/lib/settings-paths"

/** The list of the sections of the settings is a screen of the member's space on a phone (`app/(hub)/@modal/(.)me/space/settings`). Its address typed or reloaded has no page under it: it leads to the settings. */
export default function SpaceSettingsPage() {
  redirect(`${SETTINGS_PATH}/account`)
}
