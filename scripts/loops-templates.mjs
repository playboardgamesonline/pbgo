#!/usr/bin/env node
// `pnpm mail:push [--dry-run] [--only <name>]`: every e-mail of the site made, or brought up to date, as a published transactional e-mail of Loops, from the files that `packages/core/lib/mail-templates.ts` writes in `emails/loops/`
// (templates.json and one LMX body per template), then its id written in `packages/core/lib/mail-template-ids.json` and `emails/` written again with it. A template is found by the id already kept, else by its name in Loops; a
// template that Loops cannot edit through its API (one uploaded as MJML in its editor) is replaced by a new one of the same name. Needs LOOPS_API_KEY (the environment, else apps/web/.env.local). docs/accounts.md, "The e-mails"
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const API = "https://app.loops.so/api/v1"
const IDS = join(ROOT, "packages/core/lib/mail-template-ids.json")
const FOLDER = join(ROOT, "emails/loops")
const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : undefined

function apiKey() {
  if (process.env.LOOPS_API_KEY) return process.env.LOOPS_API_KEY
  const file = join(ROOT, "apps/web/.env.local")
  if (existsSync(file)) for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = /^LOOPS_API_KEY=(.*)$/.exec(line.trim())
    if (match && match[1]) return match[1].replace(/^["']|["']$/g, "")
  }
  console.error("✗ No LOOPS_API_KEY (the environment, or apps/web/.env.local: `pnpm secrets pull`)")
  process.exit(1)
}

const key = dryRun ? "" : apiKey()

async function loops(method, path, body) {
  const response = await fetch(API + path, { method, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
  const text = await response.text()
  let json
  try { json = text ? JSON.parse(text) : {} } catch { json = { message: text.slice(0, 300) } }
  if (response.status === 429) { await new Promise((r) => setTimeout(r, 1500)); return loops(method, path, body) }
  return { status: response.status, ok: response.ok, json }
}

const must = (result, what) => {
  if (!result.ok) throw new Error(`${what}: Loops answered ${result.status} ${JSON.stringify(result.json).slice(0, 500)}`)
  return result.json
}

async function listAll() {
  const all = []
  let cursor
  do {
    const page = must(await loops("GET", `/transactional-emails?perPage=50${cursor ? `&cursor=${cursor}` : ""}`), "list")
    all.push(...page.data)
    cursor = page.pagination?.nextCursor
  } while (cursor)
  return all
}

const templates = JSON.parse(readFileSync(join(FOLDER, "templates.json"), "utf8")).filter((t) => !only || t.name === only)
const ids = JSON.parse(readFileSync(IDS, "utf8"))

if (dryRun) {
  for (const t of templates) console.log(`${t.name}: "${t.title}", ${ids[t.name] ? `update ${ids[t.name]}` : "find by name or create"}, ${readFileSync(join(FOLDER, t.lmx), "utf8").length} characters of LMX`)
  process.exit(0)
}

const existing = await listAll()
let failed = false
for (const t of templates) {
  try {
    const lmx = readFileSync(join(FOLDER, t.lmx), "utf8")
    const content = { subject: t.subject, previewText: t.previewText, fromName: t.fromName, fromEmail: t.fromEmail, replyToEmail: t.replyToEmail, emailFormat: "styled", lmx }
    let email = existing.find((e) => e.id === ids[t.name]) ?? existing.find((e) => e.name === t.title)
    let draft
    if (email) {
      draft = must(await loops("POST", `/transactional-emails/${email.id}/draft`), `${t.name}: draft`)
      const message = await loops("GET", `/email-messages/${draft.draftEmailMessageId}`)
      if (message.status === 409) {
        console.log(`  ${t.name}: "${t.title}" (${email.id}) cannot be edited through the API (MJML): a new one is made`)
        email = undefined
      } else draft.revision = must(message, `${t.name}: read`).contentRevisionId
    }
    if (!email) {
      const created = must(await loops("POST", "/transactional-emails", { name: t.title }), `${t.name}: create`)
      email = created
      draft = { draftEmailMessageId: created.draftEmailMessageId, revision: created.draftEmailMessageContentRevisionId }
    }
    const updated = must(await loops("POST", `/email-messages/${draft.draftEmailMessageId}`, { expectedRevisionId: draft.revision, ...content }), `${t.name}: content`)
    for (const warning of updated.warnings ?? []) console.log(`  ${t.name}: warning ${typeof warning === "string" ? warning : JSON.stringify(warning)}`)
    must(await loops("POST", `/transactional-emails/${email.id}/publish`), `${t.name}: publish`)
    ids[t.name] = email.id
    console.log(`✓ ${t.name}: "${t.title}" published (${email.id})`)
  } catch (error) {
    failed = true
    console.error(`✗ ${error.message}`)
  }
}

writeFileSync(IDS, JSON.stringify(ids, null, 2) + "\n")
execFileSync("pnpm", ["--filter", "@pbgo/core", "exec", "vitest", "run", "lib/mail-templates.test.ts"], { cwd: ROOT, env: { ...process.env, UPDATE_MAIL_TEMPLATES: "1" }, stdio: "ignore" })
console.log(failed ? "Some templates failed: see above. The ids of the others are written." : "Ids written in packages/core/lib/mail-template-ids.json and emails/ written again: commit both.")
process.exit(failed ? 1 : 0)
