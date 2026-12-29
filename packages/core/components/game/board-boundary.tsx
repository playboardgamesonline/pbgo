"use client"

import { Component, type ErrorInfo, type ReactNode } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { restartsAlone } from "../../lib/board-restart"
import { askGraphicsAgain } from "../../lib/graphics"
import { useText } from "../skin-provider"
import { StartScreen } from "./start-screen"

/**
 * Keeps an error of the board from taking the whole page with it. The game lives on the server, so a board that stops is drawn again from the table as it is, the way a reload would, and the player goes on: by itself the first time, with a button
 * when it stops again at once (`restartsAlone`). The error is handed to the browser (`reportError`), so the gamemaster's health page counts it like any other: React says nothing of an error that is caught.
 * A board that stopped because the browser no longer gives it any 3D would stop again for ever: the screen that says what to do takes its place (`NoGraphics`), and reports it.
 */
export class BoardBoundary extends Component<{ children: ReactNode; onRestart?: () => void }, { stopped: boolean }> {
  state = { stopped: false }
  private restartedAt: number | null = null

  static getDerivedStateFromError() {
    return { stopped: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("The board stopped", info.componentStack)
    if (!askGraphicsAgain()) return
    window.reportError?.(error)
    if (restartsAlone(this.restartedAt, performance.now())) this.restart()
  }

  restart = () => {
    this.restartedAt = performance.now()
    this.props.onRestart?.()
    this.setState({ stopped: false })
  }

  render() {
    return this.state.stopped ? <BoardStopped onRestart={this.restart} /> : this.props.children
  }
}

function BoardStopped({ onRestart }: { onRestart: () => void }) {
  const t = useText()
  return (
    <div className="fixed inset-0 z-[45]">
      <StartScreen title={t("boardStoppedTitle")} subtitle={t("boardStoppedText")}>
        <Button size="xl" onClick={onRestart}>
          {t("reloadBoard")}
        </Button>
      </StartScreen>
    </div>
  )
}
