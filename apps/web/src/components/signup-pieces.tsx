import Image from "next/image"
import pieces from "./signup/pieces.webp"

/** The pieces of a game on a table (`scripts/visuals/signup.py`), over the title of the sign-up and of the code that follows it: decorative. */
export function SignupPieces() {
  return <Image src={pieces} alt="" sizes="12rem" priority className="mx-auto mb-4 h-auto w-48" />
}
