import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PRESENCE_WINDOW_MS, SEEN_WRITE_EVERY_MS } from "../server/takeover"
import { pacedPoll, POLL_ALONE_MS, POLL_AT_REST_MS, POLL_WITH_CHANNEL_MS } from "./paced-poll"

describe("pacedPoll", () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it("reads at the fast pace until the channel opens", () => {
    const read = vi.fn()
    const poll = pacedPoll(read)
    vi.advanceTimersByTime(POLL_ALONE_MS * 3)
    expect(read).toHaveBeenCalledTimes(3)
    poll.stop()
  })

  it("slows down while the channel is open, and speeds up again when it is cut", () => {
    const read = vi.fn()
    const poll = pacedPoll(read)
    poll.setOpen(true)
    vi.advanceTimersByTime(POLL_WITH_CHANNEL_MS * 2)
    expect(read).toHaveBeenCalledTimes(2)
    poll.setOpen(false)
    vi.advanceTimersByTime(POLL_ALONE_MS)
    expect(read).toHaveBeenCalledTimes(3)
    poll.stop()
  })

  it("does not start its wait again when it is told what it knows", () => {
    const read = vi.fn()
    const poll = pacedPoll(read)
    vi.advanceTimersByTime(POLL_ALONE_MS - 1)
    poll.setOpen(false)
    vi.advanceTimersByTime(1)
    expect(read).toHaveBeenCalledTimes(1)
    poll.stop()
  })

  it("waits its whole time again after a read that something else asked for", () => {
    const read = vi.fn()
    const poll = pacedPoll(read)
    poll.setOpen(true)
    vi.advanceTimersByTime(POLL_WITH_CHANNEL_MS - 1)
    poll.restart()
    vi.advanceTimersByTime(POLL_WITH_CHANNEL_MS - 1)
    expect(read).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(read).toHaveBeenCalledTimes(1)
    poll.stop()
  })

  it("hardly reads a table at rest, and takes its pace back when a new game begins", () => {
    const read = vi.fn()
    const poll = pacedPoll(read)
    poll.setOpen(true)
    poll.setAtRest(true)
    vi.advanceTimersByTime(POLL_AT_REST_MS)
    expect(read).toHaveBeenCalledTimes(1)
    poll.setAtRest(false)
    vi.advanceTimersByTime(POLL_WITH_CHANNEL_MS)
    expect(read).toHaveBeenCalledTimes(2)
    poll.stop()
  })

  it("stays stopped whatever it is told afterwards", () => {
    const read = vi.fn()
    const poll = pacedPoll(read)
    poll.stop()
    poll.restart()
    poll.setOpen(true)
    poll.setAtRest(true)
    vi.advanceTimersByTime(POLL_AT_REST_MS * 2)
    expect(read).not.toHaveBeenCalled()
  })

  it("reads nothing once it is stopped", () => {
    const read = vi.fn()
    const poll = pacedPoll(read)
    poll.setOpen(true)
    poll.stop()
    vi.advanceTimersByTime(POLL_WITH_CHANNEL_MS * 3)
    expect(read).not.toHaveBeenCalled()
  })

  it("keeps a player present even when two reads in a row are lost", () => {
    expect(POLL_WITH_CHANNEL_MS * 3 + SEEN_WRITE_EVERY_MS).toBeLessThanOrEqual(PRESENCE_WINDOW_MS)
  })
})
