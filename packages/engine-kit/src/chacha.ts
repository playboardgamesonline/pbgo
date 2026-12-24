function quarterRound(x: Uint32Array, a: number, b: number, c: number, d: number): void {
  const mix = (to: number, from: number, onto: number, turn: number) => {
    x[to] = x[to]! + x[from]!
    const y = x[onto]! ^ x[to]!
    x[onto] = (y << turn) | (y >>> (32 - turn))
  }
  mix(a, b, d, 16)
  mix(c, d, b, 12)
  mix(a, b, d, 8)
  mix(c, d, b, 7)
}

/** The block function of ChaCha20 (RFC 8439, 2.3): sixteen words from a key, a counter and a nonce. `rng.ts` draws from it; it is no part of the kit. */
export function chachaBlock(key: Uint32Array, counter: number, nonce: readonly [number, number, number]): Uint32Array {
  const start = Uint32Array.from([0x61707865, 0x3320646e, 0x79622d32, 0x6b206574, ...key, counter, ...nonce])
  const x = start.slice()
  for (let round = 0; round < 10; round++) {
    quarterRound(x, 0, 4, 8, 12)
    quarterRound(x, 1, 5, 9, 13)
    quarterRound(x, 2, 6, 10, 14)
    quarterRound(x, 3, 7, 11, 15)
    quarterRound(x, 0, 5, 10, 15)
    quarterRound(x, 1, 6, 11, 12)
    quarterRound(x, 2, 7, 8, 13)
    quarterRound(x, 3, 4, 9, 14)
  }
  return x.map((word, i) => word + start[i]!)
}
