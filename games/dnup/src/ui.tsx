"use client"

/**
 * The game's client components for @pbgo/core: the logo alone until the board exists (`engine-board`). Without a `Game`, a table that is started outside
 * production never loads; in production a game that is not live stays "coming soon". The template's demo board, in `components/board` and `components/game`,
 * waits there for the board step, which loads the new `Game` here with `dynamic`, so that the hub carries no three.js.
 */
export { Logo } from "./components/logo"
