"use client"

import { useId, useState } from "react"
import type { SwitchPreferenceName } from "@pbgo/accounts"
import { savePreference } from "@pbgo/accounts/client"
import { trackClient } from "@pbgo/analytics/client"
import { Alert, AlertDescription } from "@pbgo/ui/platform/alert"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@pbgo/ui/platform/item"
import { Label } from "@pbgo/ui/platform/label"
import { Spinner } from "@pbgo/ui/platform/spinner"
import { Switch } from "@pbgo/ui/platform/switch"
import { ToggleGroup, ToggleGroupItem } from "@pbgo/ui/platform/toggle-group"
import { changing, failureOf } from "@/lib/settings-change"

/**
 * A preference of the account as a row: what it is, a line that says what it does and a switch. The new choice shows at once and goes back to the old one, with a sentence, if the account could not be written (`savePreference`: one key of the
 * account's metadata for each preference, the others untouched). It is the same row for every preference of the notifications and the privacy pages, so that none has a look of its own. `words` names the two sides of a choice that a switch would not say (Public or Private): the row then has the two, one of them picked, in place of the switch.
 */
export function PreferenceRow({ name, title, description, initial, demo, words }: { name: SwitchPreferenceName; title: string; description: string; initial: boolean; demo: boolean; words?: { off: string; on: string } }) {
  const id = useId()
  const [on, setOn] = useState(initial)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function choose(next: boolean) {
    const previous = on
    setOn(next)
    setPending(true)
    setError(null)
    const outcome = await changing(demo, () => savePreference(name, next))
    setPending(false)
    const failure = failureOf(outcome)
    if (failure) {
      setOn(previous)
      setError(failure)
      return
    }
    // The choice to hide the games is the one preference a profile page reads (PLT-39): how many members make it is what the analytics are told, never who
    if (name === "hideHistory") trackClient("profile_history_hidden", { hidden: next })
  }

  return (
    <>
      {/* The two sides of a choice are wide: under what they choose where the row is narrow, so that its text is read whole */}
      <Item className={words && "max-lg:flex-col max-lg:items-stretch"}>
        <ItemContent>
          <ItemTitle>
            {words ? <span id={id}>{title}</span> : <Label htmlFor={id}>{title}</Label>}
          </ItemTitle>
          <ItemDescription className={words && "line-clamp-none"}>{description}</ItemDescription>
        </ItemContent>
        <ItemActions>
          {pending && <Spinner />}
          {words ? (
            <ToggleGroup type="single" variant="segmented" value={on ? "on" : "off"} onValueChange={(next) => next && void choose(next === "on")} aria-labelledby={id} disabled={pending} className="lg:w-44">
              <ToggleGroupItem value="off">{words.off}</ToggleGroupItem>
              <ToggleGroupItem value="on">{words.on}</ToggleGroupItem>
            </ToggleGroup>
          ) : (
            <Switch id={id} checked={on} onCheckedChange={choose} disabled={pending} />
          )}
        </ItemActions>
      </Item>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </>
  )
}
