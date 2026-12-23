import { Spinner } from "@pbgo/ui/platform/spinner"

/** The sheet while what it holds is asked for. */
export default function CreateSheetLoading() {
  return (
    <div className="flex flex-1 items-center justify-center text-muted-foreground">
      <Spinner className="size-6" />
    </div>
  )
}
