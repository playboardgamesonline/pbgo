import { redirect } from "next/navigation"

/** The member's space on a phone is a view over the page they are on (`app/(hub)/@modal/(.)me/space`). Its address typed or reloaded has no page under it: it leads to their profile, which says the same. */
export default function SpacePage() {
  redirect("/me/profile")
}
