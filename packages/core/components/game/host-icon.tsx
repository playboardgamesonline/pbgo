import { useSkin, useText } from "../skin-provider"

/** The mark a game gives its winners in place of the crown (`hostIcon` of its skin): an image used as a mask, in the colour of the text around it. Nothing for a game that gives none. Drawn by the end screen */
export function HostIcon({ className }: { className?: string }) {
  const { hostIcon } = useSkin()
  const t = useText()
  if (!hostIcon) return null
  return <span aria-label={t("host")} role="img" className={className} style={{ maskImage: `url(${hostIcon})`, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center" }} />
}
