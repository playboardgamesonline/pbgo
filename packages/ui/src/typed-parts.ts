/** A letter as it is compared: with no case and no accent. */
const fold = (letter: string) => letter.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

/** Whether a letter is part of a word: what comes before the start of one is not. */
const inWord = (letter: string | undefined) => letter !== undefined && /[\p{L}\p{N}]/u.test(letter)

/**
 * A title cut where the words of a text start its own ("lov" in "Love Letter": "Lov", "e Letter"), accents and case aside, for the suggestions of a search to say why each one is there. One part, not typed, when the text starts no word of it
 * (a game found by its designer).
 */
export function typedParts(title: string, text: string): { text: string; typed: boolean }[] {
  const letters = [...title]
  const folded = letters.map(fold)
  const typed = letters.map(() => false)
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    const wanted = [...word].map(fold)
    for (let start = 0; start + wanted.length <= folded.length; start++) {
      if (inWord(letters[start - 1]) || !wanted.every((letter, index) => folded[start + index] === letter)) continue
      typed.fill(true, start, start + wanted.length)
    }
  }
  const parts: { text: string; typed: boolean }[] = []
  letters.forEach((letter, index) => {
    const last = parts.at(-1)
    if (last && last.typed === typed[index]) last.text += letter
    else parts.push({ text: letter, typed: typed[index] })
  })
  return parts
}
