# CLAUDE.md

Guidance for Claude Code in this repository.

## What this is

The static GitHub Pages page that opens pasaporte-android's share links. The link and file contract is fixed by pasaporte-android (`ShareRepository` and `AgeShare`, and the "Share links" section of its CLAUDE.md, https://github.com/elpasaporte/pasaporte-android); this page must stay byte-compatible with it. The README explains the setup; `docs/design.md` explains the share flow, the expiry and the security model.

## Commands: always `just`

```bash
just install   # pnpm install --frozen-lockfile
just ci        # biome, vitest, vendor check: what CI runs
just fmt       # biome format and safe fixes
just vendor    # rebuild vendor/ from the pinned age-encryption
just serve     # serve _site/ on http://localhost:8000
```

The justfile calls the binaries in `node_modules/.bin` directly: pnpm 12 reports a passing `pnpm exec biome check` as a failure.

## Rules that matter

- **The contract does not move here.** A link is `<base>#<id>.<AGE-SECRET-KEY-1…>`: `<id>` is 32 lower-case hex characters, the identity is an upper-case X25519 age identity. Files are age v1 binary at `s/<id>.age`. Commits are `share: add <id>`, `share: revoke <id>` and, from the daily workflow, `share: expire <id>`. Change the contract in pasaporte-android first.
- **The key never leaves the fragment.** No request, log, storage or error message may contain it, and `app.js` clears `location.hash` with `history.replaceState` before it fetches anything.
- **X25519 only.** Never accept a passphrase (`age -p`) or a post-quantum identity: the files are public, and the phone makes neither.
- **No inline script or style, no third-party code.** The CSP `<meta>` in `index.html` allows only `'self'`. Keep `referrer` `no-referrer` and robots `noindex`.
- **Vendor typage, never edit the bundle.** `vendor/age-encryption-<version>.js` comes from `scripts/vendor.mjs` and the version in `package.json`; `just ci` fails when it differs. Bump the version, run `just vendor`, and change the import in `app.js` (a test checks that the import matches).
- **The look is puente's.** The tokens in `style.css` are copied from puente's `web-extension/theme.css`; change them there first.
- **This repository is public.** Never commit a real share, a key, a token, an email address or a log from a real store. `s/` holds only `.gitkeep` here; tests make their own identities.
