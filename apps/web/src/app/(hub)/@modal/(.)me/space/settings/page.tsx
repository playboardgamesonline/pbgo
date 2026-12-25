import { requireAccount } from "@pbgo/accounts/server"
import { SettingsList } from "@/components/settings-nav"
import { SETTINGS_PATH } from "@/lib/settings-paths"

/** The list of the sections of the settings in the member's space on a phone (`MemberSpace`): the screen between their profile and a section. */
export default async function SpaceSettings() {
  await requireAccount(`${SETTINGS_PATH}/account`)
  return <SettingsList />
}
