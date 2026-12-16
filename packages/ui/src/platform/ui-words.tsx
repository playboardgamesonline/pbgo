"use client"

import * as React from "react"
import { UI_WORDS, type UiWords } from "../words"

// The words of the platform's components in the language of the page (`../words`): the page hands its own to the provider, and every component under it reads them. Without a provider, English.
const UiWordsContext = React.createContext<UiWords>(UI_WORDS)

function UiWordsProvider({ words, children }: { words: UiWords; children: React.ReactNode }) {
  return <UiWordsContext.Provider value={words}>{children}</UiWordsContext.Provider>
}

/** The words of the page's language for the platform's components. */
const useUiWords = (): UiWords => React.useContext(UiWordsContext)

export { UiWordsProvider, useUiWords }
