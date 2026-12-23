"use client"

import { useState } from "react"
import { BottomSheet } from "@pbgo/ui/platform/bottom-sheet"
import { Button } from "@pbgo/ui/platform/button"

/** A bottom sheet that a button opens, for the docs. */
export function BottomSheetDemo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Create a table
      </Button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Create a table">
        <p className="px-6 text-muted-foreground">The settings of the table.</p>
        <div className="sticky bottom-0 mt-auto p-6">
          <Button size="2xl" className="w-full" onClick={() => setOpen(false)}>
            Open a table
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}
