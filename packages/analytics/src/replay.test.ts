import { describe, expect, it } from "vitest"
import { hideNames, hidePeople, maskCanvas, NO_PICTURE, replayLabel, replayPicture, replayRegions, replayText } from "./replay"

/** An element that is, or holds, something marked with the class or the tag of a selector */
const element = ({ inside = false, holds = false } = {}) => ({ closest: () => (inside ? {} : null), querySelector: () => (holds ? {} : null) })

describe("hidePeople", () => {
  it("leaves a text alone until the page says whom it shows", () => {
    expect(hidePeople("gives −8 to Marly")).toBe("gives −8 to Marly")
  })

  it("hides the names of the players in any sentence, and the rest stays readable", () => {
    hideNames(["Marly", "Ann", "Ann Lee", "Jo", "a.b*c", "🦊 Fox", "小明", "  ", "Renée"])
    expect(hidePeople("gives −8 to Marly")).toBe("gives −8 to *****")
    expect(hidePeople("Ann Lee, Ann and Marly")).toBe("*** ***, *** and *****")
    expect(hidePeople("Ann Ann Ann")).toBe("*** *** ***")
    expect(hidePeople("Marly's turn, d'Ann, Marlys Karten, MARLY")).toBe("*****'s turn, d'***, *****s Karten, *****")
    expect(hidePeople("a.b*c plays 🦊 Fox")).toMatch(/^\*{5} plays \*+ \*{3}$/)
    expect(hidePeople("Renée joue")).toBe("***** joue")
  })

  it("does not read a name inside a longer word, but does where words have no space between them", () => {
    expect(hidePeople("Joue, banjo, Annexe")).toBe("Joue, banjo, Annexe")
    expect(hidePeople("轮到小明了")).toBe("轮到**了")
    expect(hidePeople("Marlyの番")).toBe("*****の番")
  })

  it("hides an e-mail address wherever it is written", () => {
    expect(hidePeople("Signed in as someone.else@example.co.uk.")).toBe("Signed in as **************************.")
  })
})

describe("the texts and labels of the page", () => {
  it("writes stars for what is marked, and for a text it knows nothing of", () => {
    expect(replayText("Anything 12", element({ inside: true }))).toBe("******** **")
    expect(replayText("Anything", null)).toBe("********")
    expect(replayText("plays a 7", element())).toBe("plays a 7")
    expect(replayText("steals from Marly", element())).toBe("steals from *****")
  })

  it("hides a name in a label, and the whole label of what is masked", () => {
    hideNames(["Marly", "flex"])
    expect(replayLabel("aria-label", "Choose Marly", element())).toBe("Choose *****")
    expect(replayLabel("title", "Somebody", element({ inside: true }))).toBe("********")
    expect(replayLabel("aria-label", "Account of Somebody", element({ holds: true }))).toBe("******* ** ********")
    expect(replayLabel("class", "flex items-center", element({ holds: true }))).toBe("flex items-center")
  })

  it("leaves out the picture of an account, not ours", () => {
    const origin = "https://x.app"
    expect(replayPicture("src", "https://lh3.googleusercontent.com/a/abc", origin)).toBe(NO_PICTURE)
    expect(replayPicture("src", "//cdn.discordapp.com/avatars/1/2.png", origin)).toBe(NO_PICTURE)
    for (const ours of ["/api/hub/avatar/fox", "https://x.app/api/hub/avatar/fox", "https://cdn.sanity.io/images/a/b.png", "data:image/png;base64,AAAA", "blob:https://x.app/1"]) expect(replayPicture("src", ours, origin)).toBe(ours)
    expect(replayPicture("href", "https://boardgamegeek.com/", origin)).toBe("https://boardgamegeek.com/")
  })
})

describe("replayRegions", () => {
  it("asks the canvas where it shows people, and leaves out the frames of one that nobody spoke for", () => {
    const canvas = {}
    expect(replayRegions(canvas)).toBeNull()
    const region = { x: 1, y: 2, width: 3, height: 4 }
    const forget = maskCanvas(canvas, () => [region])
    expect(replayRegions(canvas)).toEqual([region])
    forget()
    expect(replayRegions(canvas)).toBeNull()
  })
})
