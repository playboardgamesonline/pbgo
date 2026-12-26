"use client"

import type { Party, RoleKey } from "@secret-hitler/engine"
import { missing } from "@pbgo/core/lib/missing"
import { type CardSize, paintFace, standIn } from "@pbgo/table"
import { use } from "react"
import type { Texture } from "three"
import type { ClientCatalog, PictureSlot } from "../../lib/catalog"
import { PAPER, PARTY_COLORS, ROLE_COLORS } from "../../lib/parties"
import type { Vocabulary } from "../../lib/words"
import { BALLOT, POLICY, ROLE } from "./layout"

/** Pixels across a face: the size of the pictures of the table study (a Policy 640 wide, a role 744, a ballot 1039) */
const ACROSS = { policy: 640, role: 744, ballot: 1039 }

async function decode(url: string): Promise<HTMLImageElement | null> {
  try {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.src = url
    await image.decode()
    return image
  } catch (error) {
    console.error(`[textures] ${url} could not be loaded`, error)
    return null
  }
}

const SLOTS: readonly { slot: PictureSlot; size: CardSize; across: number }[] = [
  ...(["policy-liberal", "policy-fascist", "policy-back", "pile-draw", "pile-discard"] as const).map((slot) => ({ slot, size: POLICY, across: ACROSS.policy })),
  ...(["role-liberal", "role-fascist", "role-hitler", "role-back", "membership-liberal", "membership-fascist", "membership-back"] as const).map((slot) => ({ slot, size: ROLE, across: ACROSS.role })),
  ...(["ballot-ja", "ballot-nein", "ballot-back"] as const).map((slot) => ({ slot, size: BALLOT, across: ACROSS.ballot })),
]

type Pictures = Partial<Record<PictureSlot, Texture>>

const loading = new Map<string, Promise<Pictures>>()

/** The pictures of a catalog, loaded once for the page */
function load(catalog: ClientCatalog): Promise<Pictures> {
  const id = JSON.stringify(catalog.pictures)
  let promise = loading.get(id)
  if (!promise) {
    promise = Promise.all(
      SLOTS.map(async ({ slot, size, across }) => {
        const url = catalog.pictures[slot]
        const image = url ? await decode(url) : null
        return [slot, image ? paintFace(`${slot}:${url}`, size, (g, w, h) => g.drawImage(image, 0, 0, w, h), across) : null] as const
      }),
    ).then((entries) => Object.fromEntries(entries.filter(([, texture]) => texture !== null)) as Pictures)
    loading.set(id, promise)
  }
  return promise
}

export type Faces = {
  policy: (party: Party) => Texture
  policyBack: Texture
  role: (role: RoleKey) => Texture
  roleBack: Texture
  membership: (party: Party) => Texture
  membershipBack: Texture
  ballot: (ja: boolean) => Texture
  ballotBack: Texture
}

/**
 * The faces and the backs of the cards, from the pictures of the catalog. It suspends until they are in, so the `Table` reports itself loaded once the cards can be drawn. The game's Sanity project
 * does not exist yet, so every card is a stand-in in the stand-in colours of `lib/parties.ts`, with its name in its corner and the key of the missing picture across it: the gap stays in sight.
 */
export function useFaces(catalog: ClientCatalog): Faces {
  const pictures = use(load(catalog))
  const { words } = catalog
  const card = (slot: PictureSlot, size: CardSize, color: string, corner?: string) => pictures[slot] ?? standIn(slot, size, { color, label: missing(slot), corner })
  return {
    policy: (party) => card(`policy-${party}`, POLICY, PARTY_COLORS[party].card, partyWord(words, party)),
    policyBack: card("policy-back", POLICY, PAPER.back),
    role: (role) => card(`role-${role}`, ROLE, ROLE_COLORS[role], roleWord(words, role)),
    roleBack: card("role-back", ROLE, PAPER.back),
    membership: (party) => card(`membership-${party}`, ROLE, PARTY_COLORS[party].card, partyWord(words, party)),
    membershipBack: card("membership-back", ROLE, PAPER.back),
    ballot: (ja) => card(ja ? "ballot-ja" : "ballot-nein", BALLOT, ja ? PAPER.ja : PAPER.nein, ja ? words.ballotJa : words.ballotNein),
    ballotBack: card("ballot-back", BALLOT, PAPER.back),
  }
}

const partyWord = (words: Vocabulary, party: Party) => (party === "liberal" ? words.partyLiberal : words.partyFascist)
const roleWord = (words: Vocabulary, role: RoleKey) => ({ liberal: words.roleLiberal, fascist: words.roleFascist, hitler: words.roleHitler })[role]
