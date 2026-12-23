"use client"

import { useState } from "react"
import { Button } from "@pbgo/ui/platform/button"
import { SideView } from "@pbgo/ui/platform/side-view"

/** A side view that a button opens, for the docs. */
export function SideViewDemo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Your profile
      </Button>
      <SideView open={open} onClose={() => setOpen(false)} title="Your profile" backLabel="Back">
        <p className="px-6 pt-4 text-muted-foreground">Your friends and your messages.</p>
      </SideView>
    </>
  )
}
