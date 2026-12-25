/** The first and the last day of the year that the title wears its hat, month and day. */
const FROM = "12-01"
const TO = "01-06"

/** Whether it is the time of the year for the hat. */
function isHatSeason(now: Date): boolean {
  const day = now.toISOString().slice(5, 10)
  return day >= FROM || day <= TO
}

export { isHatSeason }
