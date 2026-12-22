import { Badge } from "@pbgo/ui/platform/badge"

/** The member's level in words ("Level 12"), as the career has it at its top right: as tall as the buttons it stands level with. */
export function LevelBadge({ text }: { text: string }) {
  return (
    <Badge variant="secondary" className="h-10 rounded-xl px-4 text-sm tabular-nums">
      {text}
    </Badge>
  )
}
