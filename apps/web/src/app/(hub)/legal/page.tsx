import type { Metadata } from "next"
import { HoverLink as Link } from "@/components/hover-link"
import { LegalFrame } from "@/components/legal-page"
import { LEGAL_LINK, Mail, Out, P } from "@/components/legal-text"
import { PUBLISHER, SITE_NAME } from "@/site"

export const metadata: Metadata = { title: "Legal Notice", alternates: { canonical: "/legal" } }

/**
 * Who publishes the site, who hosts it, and what the games are, in the frame of the other legal pages (English only). The footer does not link to it: the owner is not sure the site needs a notice
 * of its own (other sites have none), so it stays at its address, unlinked, until they decide: keep it, fold it into the terms of use, or drop it. It is the claims contact and the "unofficial
 * adaptation" line that PLT-11 asks for.
 */
export default function Legal() {
  return (
    <LegalFrame
      locale="en"
      title="Legal Notice"
      sections={[
        {
          id: "publisher",
          title: "Publisher",
          body: (
            <P>
              {SITE_NAME} is published by <Out href={PUBLISHER.url}>{PUBLISHER.name}</Out>. Contact: <Mail />
            </P>
          ),
        },
        { id: "hosting", title: "Hosting", body: <P>Vercel Inc. (vercel.com).</P> },
        {
          id: "games",
          title: "Games",
          body: <P>The games on this site are unofficial, free online adaptations. The names, trademarks and worlds of the board games mentioned belong to their respective owners.</P>,
        },
        {
          // Where `/legal#cookies` used to lead, before the cookies were a section of the privacy policy
          id: "cookies",
          title: "Cookies, storage and statistics",
          body: (
            <P>
              What the site keeps on your device, and what it measures, is in the{" "}
              <Link href="/privacy#cookies" className={LEGAL_LINK}>
                Privacy Policy
              </Link>
              .
            </P>
          ),
        },
      ]}
    />
  )
}
