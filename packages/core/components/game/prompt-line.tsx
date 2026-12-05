/** There is a sentence to say: not nothing, not `false` (a condition that did not hold), not an empty string */
export const hasPrompt = (prompt: React.ReactNode) => prompt !== undefined && prompt !== null && prompt !== false && prompt !== ""

/**
 * What the viewer has to do now (`Ticker`'s `prompt`), for visitors who do not see the screen. The banner writes no instruction: what can be played lights up on the table, and that is the instruction. A visitor who cannot see the table light up is told in
 * words instead: the game's sentence, in the visitor's language, is read out in a polite live region when it changes, and is never drawn.
 *
 * The region is always there, so that a change is announced. A sentence that names a player gives the name as a `PlayerName`; the region is masked in recordings as a whole, as the announcements' is.
 */
export function PromptLine({ prompt }: { prompt?: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="ph-mask sr-only">
      {hasPrompt(prompt) ? prompt : null}
    </div>
  )
}
