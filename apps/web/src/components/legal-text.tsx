import type { ReactNode } from "react"
import Link from "next/link"
import { ConsentLink } from "@pbgo/analytics/client"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@pbgo/ui/platform/table"
import { localizedPath } from "@/lib/i18n/locales"
import type { LegalDocId, LegalLocale } from "@/lib/legal-pages"
import { CONTACT } from "@/site"

// The pieces the texts of the legal pages are written with (`lib/legal/`): a paragraph, its lead words, a list, a table, the links. The frame around them is `legal-page.tsx`.

/** A link inside the text of a legal page. */
export const LEGAL_LINK = "text-foreground underline decoration-muted-foreground underline-offset-4 transition-colors hover:decoration-foreground"

/** A section of a legal page: its anchor (`#cookies-we-need`), its title, and what it says. The frame numbers the sections and lists them in its side menu. */
export type LegalSectionText = { id: string; title: string; body: ReactNode }

/** One of the few lines at the top of a page that say the essentials before the detail, the way Arc's privacy policy opens on its promises. */
export type LegalPoint = { title: string; text: ReactNode }

/** The text of a legal page in one language. */
export type LegalDoc = {
  /** The title of the page, the footer's (`CHROME_TEXTS[locale].legal`). */
  title: string
  /** The page's description, for search engines and shares. */
  description: string
  /** The day the text last changed (`2026-12-17`): change it with the text. */
  updated: string
  /** A text the owner (or a lawyer) has not validated: the page says it is a draft, and search engines are kept out of it. */
  draft: boolean
  /** The paragraph under the title: what the page is for. */
  intro: ReactNode
  summary?: readonly LegalPoint[]
  sections: readonly LegalSectionText[]
}

/** A paragraph. */
export const P = ({ children }: { children: ReactNode }) => <p>{children}</p>

/** The words of a paragraph that carry its point, in the full text colour (the rest of the text is `muted-foreground`). */
export const Lead = ({ children }: { children: ReactNode }) => <strong className="font-medium text-foreground">{children}</strong>

/** A small title inside a section, for a long section in parts. */
export const Sub = ({ children }: { children: ReactNode }) => <h3 className="pt-2 font-heading text-base text-foreground">{children}</h3>

/** A bulleted list. */
export function Bullets({ items }: { items: readonly ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-muted-foreground">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  )
}

/**
 * A table of a legal page: the cookies with what they are for and how long they last, the services with what they do, how long a kind of data is kept. The first column is a name, in the mono face
 * when it is one of the code's (`mono`: a cookie, a storage key). The cells wrap, and a table wider than the column scrolls sideways.
 */
export function LegalTable({ head, rows, mono = false }: { head: readonly string[]; rows: readonly (readonly ReactNode[])[]; mono?: boolean }) {
  return (
    <Table className="text-sm">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {head.map((label) => (
            <TableHead key={label} className="h-10 px-0 pr-4 align-bottom font-medium whitespace-normal last:pr-0">
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow key={index} className="hover:bg-transparent">
            {row.map((cell, column) => (
              <TableCell
                key={column}
                className={
                  column === 0
                    ? `w-1/4 px-0 py-3 pr-4 align-top whitespace-normal text-foreground ${mono ? "font-mono text-xs break-all" : ""}`
                    : "px-0 py-3 pr-4 align-top whitespace-normal text-muted-foreground last:pr-0"
                }
              >
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** The site's address for questions, as a link. */
export const Mail = () => (
  <a className={LEGAL_LINK} href={`mailto:${CONTACT}`}>
    {CONTACT}
  </a>
)

/** A link to another legal page, in the language of the page it is on. */
export function DocLink({ to, locale, children }: { to: LegalDocId; locale: LegalLocale; children: ReactNode }) {
  return (
    <Link href={localizedPath(`/${to}`, locale)} className={LEGAL_LINK}>
      {children}
    </Link>
  )
}

/** A link to a section of the same page (`#cookies`). */
export function Here({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={`#${to}`} className={LEGAL_LINK}>
      {children}
    </a>
  )
}

/** An outside link, in a new tab. */
export const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className={LEGAL_LINK} href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
)

/** The link that opens the cookie banner again, to change one's choice. */
export const Consent = ({ children }: { children: ReactNode }) => <ConsentLink className={`cursor-pointer ${LEGAL_LINK}`}>{children}</ConsentLink>
