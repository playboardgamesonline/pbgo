import { Button } from "@pbgo/ui/platform/button"
import { CONTACT } from "@/site"

/**
 * The invitation to the publishers to write: a line and a button that opens a mail to the contact address, which is how the contracts for the games begin. The About page has it, and so does the Pricing page when it is open
 * (`PRICING_OPEN`): it used to be that page's alone.
 * The words are the page's language (`texts`, from `ABOUT_TEXTS`), English when it gives none; the mail's subject stays English, for the inbox that reads it.
 */
export function PublisherCall({ texts = { line: "Are you a publisher? I would love to hear from you.", button: "Get in touch" } }: { texts?: { line: string; button: string } }) {
  return (
    <aside aria-label="Publishers" className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
      <p className="text-lg text-muted-foreground">{texts.line}</p>
      <Button asChild size="lg" variant="outline">
        <a href={`mailto:${CONTACT}?subject=Publisher%20enquiry`}>{texts.button}</a>
      </Button>
    </aside>
  )
}
