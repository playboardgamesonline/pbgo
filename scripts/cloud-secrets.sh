#!/usr/bin/env bash
# The SessionStart hook of Claude's cloud sessions (.claude/settings.json): installs bws (the CLI of Bitwarden Secrets Manager) and
# writes the keys of the vault's pbgo-dev project to apps/web/.env.local (`pnpm secrets pull`), so that a session seeds Sanity,
# publishes a draft or runs the app without anybody copying a token. Does nothing outside a cloud session (CLAUDE_CODE_REMOTE) or
# without BWS_ACCESS_TOKEN, which the cloud environment holds (the machine account "Claude cloud", reading pbgo-dev only). Never
# fails the session and never prints a value: one line says what was done
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
[ -n "${BWS_ACCESS_TOKEN:-}" ] || { echo "Vault: no BWS_ACCESS_TOKEN in this environment, apps/web/.env.local not filled (docs/supabase-and-env.md, \"The vault\")"; exit 0; }

# bws, pinned with its checksum, in ~/.local/bin (put on the PATH of the session's commands through CLAUDE_ENV_FILE)
BWS_VERSION="2.1.0"
BIN="$HOME/.local/bin"
if ! command -v bws >/dev/null && [ ! -x "$BIN/bws" ]; then
  case "$(uname -m)" in x86_64|amd64) ARCH=x86_64 ;; aarch64|arm64) ARCH=aarch64 ;; *) echo "Vault: no bws for $(uname -m)"; exit 0 ;; esac
  ZIP="bws-$ARCH-unknown-linux-gnu-$BWS_VERSION.zip"
  URL="https://github.com/bitwarden/sdk-sm/releases/download/bws-v$BWS_VERSION"
  T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
  if curl -fsSL -o "$T/$ZIP" "$URL/$ZIP" && curl -fsSL -o "$T/sums.txt" "$URL/bws-sha256-checksums-$BWS_VERSION.txt" \
    && [ "$(grep " $ZIP\$" "$T/sums.txt" | cut -d' ' -f1)" = "$(sha256sum "$T/$ZIP" | cut -d' ' -f1)" ] \
    && mkdir -p "$BIN" && unzip -o -q "$T/$ZIP" -d "$BIN" && chmod +x "$BIN/bws"; then :
  else echo "Vault: bws $BWS_VERSION could not be installed (network, or a checksum that does not match)"; exit 0; fi
fi
case ":$PATH:" in *":$BIN:"*) ;; *) export PATH="$BIN:$PATH"; [ -n "${CLAUDE_ENV_FILE:-}" ] && echo "export PATH=\"$BIN:\$PATH\"" >> "$CLAUDE_ENV_FILE" ;; esac

if OUT="$(node "$ROOT/scripts/secrets.mjs" pull 2>&1)"; then echo "Vault: $(echo "$OUT" | tail -1 | sed 's/^ *✓ //')"
else echo "Vault: nothing pulled ($(echo "$OUT" | tail -1 | sed -e 's/^ *✗ //' -e 's/^ *! //'))"; fi
exit 0
