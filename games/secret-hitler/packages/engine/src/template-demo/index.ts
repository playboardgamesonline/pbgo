/**
 * The template's demo engine (La Plus Haute), kept only while the binding's board is still the template's: the board, its tests and the binding's `GAME` import it from
 * `@secret-hitler/engine/template-demo` until the skill `engine-board` wires the Secret Hitler engine (`.`) into the binding and deletes this folder.
 */
export * from "@pbgo/engine-kit"
export * from "./types"
export { demo as GAME, DEMO_OPTIONS, results } from "./game"
