#!/usr/bin/env node
// pnpm secrets <status | login | import | put | pull | export | run>
// The secrets of the project in Bitwarden Secrets Manager (the `bws` CLI), so that nobody copies a token by hand: the owner's Mac,
// pnpm setup-env, pnpm go-live and the cloud sessions of Claude read and write the same vault. Values are never printed.
//
// The vault has two projects, and each key lives in one of them (`projectOf`):
//   pbgo-dev   what a development machine needs and may hold: the Sanity write tokens of the games and of the platform, the Sanity
//              session that makes projects and tokens (SANITY_AUTH_TOKEN), the keys of the preview Supabase project, the preview
//              Loops key, Geoapify, BoardGameGeek, Steam, PostHog's public key, Notion's read-only integration
//   pbgo-prod  everything else: the Supabase access token and the production project, the production Loops key, the gamemaster
//              account and its session key, CRON_SECRET, the Vercel token. A key that is not named as dev is prod
// Two machine accounts read them: the owner's Mac (both projects; its access token in the macOS keychain, `pnpm secrets login`)
// and the cloud sessions (pbgo-dev only; BWS_ACCESS_TOKEN in the environment of the sessions). A cloud session never sees prod.
//
// The access token: BWS_ACCESS_TOKEN, else the macOS keychain item "pbgo-bws". The server is Bitwarden's EU cloud
// (https://vault.bitwarden.eu, where the owner's account is); BWS_SERVER_URL in the environment picks another. bws takes a value as an argument: on the machine that runs it,
// a value is in the process list for the time of one call, never on screen or in a file of the repo.
//
//   status                     where the secrets come from, which keys the vault holds (names only) and which are missing
//   login                      (macOS) stores the access token of the Mac's machine account in the keychain, typed hidden
//   import [--file <f>] [--overwrite] [--dry-run]
//                              sends ~/.config/pbgo/secrets.env (or <f>) and the dev keys of apps/web/.env.local to the vault, each
//                              to its project. A key the vault holds with another value is kept as it is, unless --overwrite
//   put <KEY> [--overwrite]    one value, read from stdin (typed hidden on a terminal), created or replaced in its project
//   pull [--file <f>]          writes the keys of pbgo-dev to apps/web/.env.local (or <f>), in place: what a cloud session runs first
//   export --out <f>           every key the token can read to <f> (mode 600), for the scripts; exit 3 when there is no vault
//   run -- <command…>          runs a command with every key the token can read in its environment

import { spawnSync } from "node:child_process"
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs"
import { homedir, platform } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const ENV_LOCAL = join(ROOT, "apps/web/.env.local")
const SECRETS_FILE = process.env.PBGO_SECRETS || join(homedir(), ".config/pbgo/secrets.env")
const PROJECTS = { dev: "pbgo-dev", prod: "pbgo-prod" }
const KEYCHAIN_SERVICE = "pbgo-bws"
/** The vault is on Bitwarden's EU cloud; BWS_SERVER_URL set in the environment wins (bws reads it itself) */
const DEFAULT_SERVER_URL = "https://vault.bitwarden.eu"
/** Exit code of export/pull when there is no vault (no token or no bws): the scripts then use the secrets file alone */
const NO_VAULT = 3

/** The keys a development machine and a cloud session may hold. Any other key is prod */
const DEV_KEYS = [
  /^SANITY_API_WRITE_TOKEN_[A-Z0-9_]+$/,
  /^SANITY_AUTH_TOKEN$/,
  /^SUPABASE_PREVIEW_PROJECT_REF$/,
  // apps/web/.env.local holds the preview project's keys, never production ones (pnpm setup-env)
  /^NEXT_PUBLIC_SUPABASE_URL$/,
  /^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY$/,
  /^SUPABASE_SECRET_KEY$/,
  /^LOOPS_PREVIEW_API_KEY$/,
  // The secret of the preview Supabase project's Send Email hook (its deployments are the previews)
  /^SUPABASE_PREVIEW_AUTH_HOOK_SECRET$/,
  /^GEOAPIFY_API_KEY$/,
  /^BGG_API_TOKEN$/,
  /^STEAM_WEB_API_KEY$/,
  /^NEXT_PUBLIC_POSTHOG_(KEY|HOST)$/,
  /^NOTION_API_KEY$/,
  // The gamemaster's reads of PostHog (a key that may only read) and the owner's own accounts, which its dashboard leaves out
  /^POSTHOG_(PERSONAL_API_KEY|PROJECT_ID)$/,
  /^GAMEMASTER_HIDDEN_MEMBERS$/,
]
export const projectOf = (key) => (DEV_KEYS.some((re) => re.test(key)) ? "dev" : "prod")
/** The name a vault key has in apps/web/.env.local (the preview Loops key is the app's LOOPS_API_KEY there, as pnpm setup-env writes it) */
const LOCAL_NAME = { LOOPS_PREVIEW_API_KEY: "LOOPS_API_KEY" }
const KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/

const say = (s = "") => process.stdout.write(s + "\n")
const mark = (stream, color, sign) => (stream.isTTY ? `\x1b[${color}m${sign}\x1b[0m` : sign)
const ok = (s) => say(`  ${mark(process.stdout, 32, "✓")} ${s}`)
const warn = (s) => say(`  ${mark(process.stdout, 33, "!")} ${s}`)
/** On stderr, so that a script that keeps quiet the output of export or put still reads why it failed */
const fail = (s, code = 1) => { process.stderr.write(`  ${mark(process.stderr, 31, "✗")} ${s}\n`); process.exit(code) }

// ---------- .env files ----------
export function readEnv(file) {
  const out = new Map()
  if (!existsSync(file)) return out
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (m) out.set(m[1], m[2].trim().replace(/^(["'])(.*)\1$/, "$2"))
  }
  return out
}
/** Sets each pair in a .env file, in place when the key is there, mode 600 */
export function writeEnv(file, pairs) {
  const lines = existsSync(file) ? readFileSync(file, "utf8").split(/\r?\n/) : []
  for (const [key, value] of pairs) {
    const i = lines.findIndex((l) => new RegExp(`^\\s*(export\\s+)?${key}\\s*=`).test(l))
    if (i >= 0) lines[i] = `${key}=${value}`
    else { while (lines.length && lines.at(-1) === "") lines.pop(); lines.push(`${key}=${value}`) }
  }
  writeFileSync(file, lines.join("\n").replace(/\n*$/, "\n"), { mode: 0o600 })
  chmodSync(file, 0o600)
}

// ---------- the vault ----------
function accessToken() {
  if (process.env.BWS_ACCESS_TOKEN) return process.env.BWS_ACCESS_TOKEN
  if (platform() !== "darwin") return ""
  const r = spawnSync("security", ["find-generic-password", "-s", KEYCHAIN_SERVICE, "-w"], { encoding: "utf8" })
  return r.status === 0 ? r.stdout.trim() : ""
}
const hasBws = () => spawnSync("bws", ["--version"], { encoding: "utf8" }).status === 0

let TOKEN = ""
/** Runs bws with the access token in its environment; the parsed JSON, or throws with bws's own message (which holds no value) */
function bws(args) {
  const r = spawnSync("bws", [...args, "--output", "json", "--color", "no"], {
    encoding: "utf8",
    env: { BWS_SERVER_URL: DEFAULT_SERVER_URL, ...process.env, BWS_ACCESS_TOKEN: TOKEN },
    maxBuffer: 64 * 1024 * 1024,
  })
  if (r.error) throw new Error(`bws could not run: ${r.error.message}`)
  if (r.status !== 0) throw new Error((r.stderr || "").split("\n").filter(Boolean).slice(0, 3).join(" ").replace(/\s+/g, " ") || `bws exited ${r.status}`)
  return r.stdout.trim() ? JSON.parse(r.stdout) : null
}

/** Opens the vault: the projects it can read, by role, and every secret they hold. null when there is no token or no bws */
function openVault() {
  TOKEN = accessToken()
  if (!TOKEN || !hasBws()) return null
  const projects = {}
  for (const p of bws(["project", "list"]) ?? []) for (const [role, name] of Object.entries(PROJECTS)) if (p.name === name) projects[role] = p.id
  const secrets = (bws(["secret", "list"]) ?? []).filter((s) => Object.values(projects).includes(s.projectId))
  return { projects, secrets }
}
function requireVault() {
  const v = openVault()
  if (v) return v
  if (!accessToken()) fail(`No access token: BWS_ACCESS_TOKEN is not set${platform() === "darwin" ? ` and the keychain has no "${KEYCHAIN_SERVICE}" (pnpm secrets login)` : ""}`)
  fail("bws is not installed: curl https://bws.bitwarden.com/install | sh (or brew install bws)")
}

/** Puts one value in its project: "created", "updated", "same", "kept" (another value, no overwrite) or throws */
function putSecret(vault, key, value, { overwrite = false, dryRun = false } = {}) {
  if (!KEY_RE.test(key)) throw new Error(`${key} is not a variable name`)
  const role = projectOf(key)
  const found = vault.secrets.find((s) => s.key === key)
  if (found) {
    if (found.value === value) return "same"
    if (!overwrite) return "kept"
    if (!dryRun) { bws(["secret", "edit", found.id, "--value", value]); found.value = value }
    return "updated"
  }
  const projectId = vault.projects[role]
  if (!projectId) throw new Error(`the token cannot reach the project ${PROJECTS[role]} (where ${key} goes)`)
  if (!dryRun) vault.secrets.push(bws(["secret", "create", key, value, projectId]))
  return "created"
}

/** A value typed on a terminal without echo, or the whole of stdin when it is piped */
async function readValue(prompt) {
  if (!process.stdin.isTTY) {
    let data = ""
    for await (const chunk of process.stdin) data += chunk
    return data.replace(/\r?\n$/, "")
  }
  process.stdout.write(prompt)
  process.stdin.setRawMode(true)
  process.stdin.resume()
  process.stdin.setEncoding("utf8")
  return new Promise((done) => {
    let value = ""
    const onData = (c) => {
      for (const ch of c) {
        if (ch === "\r" || ch === "\n") {
          process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off("data", onData); process.stdout.write("\n")
          return done(value)
        }
        if (ch === "\u0003") { process.stdout.write("\n"); process.exit(130) }
        if (ch === "\u007f") value = value.slice(0, -1)
        else value += ch
      }
    }
    process.stdin.on("data", onData)
  })
}

// ---------- commands ----------
const argv = process.argv.slice(2)
const flag = (name) => argv.includes(name)
const option = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined }

async function main() {
  const command = argv[0]
  switch (command) {
    case "status": {
      const token = accessToken()
      say(`Access token: ${token ? (process.env.BWS_ACCESS_TOKEN ? "BWS_ACCESS_TOKEN" : `the keychain (${KEYCHAIN_SERVICE})`) : "none"}`)
      say(`bws: ${hasBws() ? "installed" : "not installed"}`)
      say(`Secrets file: ${existsSync(SECRETS_FILE) ? SECRETS_FILE : "none"}`)
      const vault = openVault()
      if (!vault) { warn("No vault: the scripts read the secrets file and apps/web/.env.local only"); return }
      for (const [role, name] of Object.entries(PROJECTS)) {
        if (!vault.projects[role]) { say(`\n${name}: not reachable with this token`); continue }
        const keys = vault.secrets.filter((s) => s.projectId === vault.projects[role]).map((s) => s.key).sort()
        say(`\n${name}: ${keys.length} key${keys.length === 1 ? "" : "s"}`)
        for (const k of keys) say(`  ${k}${projectOf(k) === role ? "" : `  (belongs in ${PROJECTS[projectOf(k)]})`}`)
      }
      const local = [...readEnv(SECRETS_FILE).keys()].filter((k) => !vault.secrets.some((s) => s.key === k) && vault.projects[projectOf(k)])
      if (local.length) warn(`In the secrets file, not in the vault: ${local.join(", ")} (pnpm secrets import)`)
      return
    }
    case "login": {
      if (platform() !== "darwin") fail("The keychain is macOS's: elsewhere, set BWS_ACCESS_TOKEN in the environment")
      say("Paste the access token of the Mac's machine account (Bitwarden › Secrets Manager › Machine accounts › Access tokens).")
      const token = await readValue("Access token (hidden): ")
      if (!token) fail("Nothing typed: nothing stored")
      // -w last with no value would prompt again; the token goes as an argument of one call of security, never to a file
      const r = spawnSync("security", ["add-generic-password", "-U", "-a", process.env.USER || "pbgo", "-s", KEYCHAIN_SERVICE, "-w", token], { stdio: "ignore" })
      if (r.status !== 0) fail("The keychain refused it")
      TOKEN = token
      process.env.BWS_ACCESS_TOKEN = token
      const vault = hasBws() ? openVault() : null
      ok(`Stored in the keychain as "${KEYCHAIN_SERVICE}"${vault ? `: it reaches ${Object.keys(vault.projects).map((r) => PROJECTS[r]).join(" and ") || "no project of PBGO"}` : ""}`)
      return
    }
    case "import": {
      const vault = requireVault()
      const file = option("--file") ?? SECRETS_FILE
      const pairs = new Map()
      // apps/web/.env.local first, for its dev keys only (it holds the preview project's keys and the gamemaster's, which stay out),
      // then the secrets file, whose value wins where both have a key
      for (const [k, v] of readEnv(ENV_LOCAL)) if (projectOf(k) === "dev" && k !== "LOOPS_API_KEY" && v) pairs.set(k, v)
      for (const [k, v] of readEnv(file)) if (v) pairs.set(k, v)
      if (!pairs.size) fail(`Nothing to import: ${file} and ${ENV_LOCAL} hold no value`)
      const counts = {}
      for (const [k, v] of pairs) {
        if (!vault.projects[projectOf(k)]) { warn(`${k}: skipped, the token cannot reach ${PROJECTS[projectOf(k)]}`); continue }
        let r
        try { r = putSecret(vault, k, v, { overwrite: flag("--overwrite"), dryRun: flag("--dry-run") }) } catch (e) { warn(`${k}: ${e.message}`); continue }
        counts[r] = (counts[r] ?? 0) + 1
        if (r === "kept") warn(`${k}: the vault has another value, kept (--overwrite to replace it)`)
        else if (r !== "same") ok(`${k}: ${r} in ${PROJECTS[projectOf(k)]}${flag("--dry-run") ? " (dry run)" : ""}`)
      }
      say(`\n${Object.entries(counts).map(([r, n]) => `${n} ${r}`).join(", ")}`)
      return
    }
    case "put": {
      const key = argv[1]
      if (!key || !KEY_RE.test(key)) fail("Usage: pnpm secrets put <KEY> [--overwrite]   (the value is read from stdin)")
      const vault = requireVault()
      const value = await readValue(`${key} (hidden): `)
      if (!value) fail("Empty value: nothing written")
      const r = putSecret(vault, key, value, { overwrite: flag("--overwrite") })
      if (r === "kept") fail(`${key}: the vault has another value (--overwrite to replace it)`)
      ok(`${key}: ${r} in ${PROJECTS[projectOf(key)]}`)
      return
    }
    case "pull": {
      const vault = openVault()
      if (!vault) { warn("No vault (no access token or no bws): nothing pulled"); process.exit(NO_VAULT) }
      if (!vault.projects.dev) fail(`The token cannot reach ${PROJECTS.dev}`)
      const file = option("--file") ?? ENV_LOCAL
      const pairs = vault.secrets.filter((s) => s.projectId === vault.projects.dev && KEY_RE.test(s.key)).map((s) => [LOCAL_NAME[s.key] ?? s.key, s.value])
      writeEnv(file, pairs)
      ok(`${pairs.length} key${pairs.length === 1 ? "" : "s"} of ${PROJECTS.dev} written to ${file.replace(ROOT + "/", "")}`)
      return
    }
    case "export": {
      const out = option("--out")
      if (!out) fail("Usage: pnpm secrets export --out <file>")
      const vault = openVault()
      if (!vault) process.exit(NO_VAULT)
      writeFileSync(out, "", { mode: 0o600 })
      writeEnv(out, vault.secrets.filter((s) => KEY_RE.test(s.key)).map((s) => [s.key, s.value]))
      return
    }
    case "run": {
      const i = argv.indexOf("--")
      const cmd = i >= 0 ? argv.slice(i + 1) : argv.slice(1)
      if (!cmd.length) fail("Usage: pnpm secrets run -- <command…>")
      const vault = requireVault()
      const env = { ...process.env }
      for (const s of vault.secrets) if (KEY_RE.test(s.key)) env[s.key] = s.value
      const r = spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit", env })
      process.exit(r.status ?? 1)
    }
    default:
      say("Usage: pnpm secrets <status | login | import [--file <f>] [--overwrite] [--dry-run] | put <KEY> [--overwrite] | pull [--file <f>] | export --out <f> | run -- <command…>>")
      process.exit(command ? 1 : 0)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => fail(e.message))
}
