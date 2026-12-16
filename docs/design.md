# How compartir works

## How a share works

1. The phone encrypts the secret with [age](https://age-encryption.org) (age v1 binary, X25519) to a fresh identity made for that share alone.
2. The phone commits the file to this repository as `s/<id>.age` with the message `share: add <id>`, where `<id>` is 16 random bytes in lower-case hex.
3. The phone shows the link once: `<page address>#<id>.<AGE-SECRET-KEY-1…>`, with the identity in upper case.
4. The page reads the fragment, removes it from the address bar and the tab's history, fetches `s/<id>.age` and decrypts it in the browser with a vendored copy of [typage](https://github.com/FiloSottile/typage). It shows the secret blurred, with Reveal and Copy buttons.

A browser never sends the fragment (everything after `#`) to a server, so GitHub stores and serves only ciphertext, and only the holder of the link can read the secret. When the file is gone, because the phone revoked it (`share: revoke <id>`) or it expired, the page says so.

A new share works about a minute after it is made, once the Pages deploy finishes. A revoked share disappears after the same delay.

## Expiry

The `pages` workflow runs every day at 03:23 UTC. It deletes each share committed more than 7 days ago with the message `share: expire <id>`, then deploys. pasaporte-android stops listing a share after the same 7 days. Run `just expire <days>` to do the same by hand.

## Security model

- The repository and its site are public, so anyone can download every ciphertext. This is safe only because each share is encrypted to its own random X25519 identity. Never encrypt a share with a passphrase (`age -p`): an attacker could guess it offline.
- The page accepts only an X25519 identity in the link. It refuses passphrase files and post-quantum identities, because the phone makes neither.
- Revoking or expiring a share deletes the file from the site, not from the git history. If a link leaks, change the secret itself.
- Anyone who can push to `main` can change the page so that it steals keys from links. Give the phone's token access to this repository only, keep the repository's collaborators to yourself, and read every change to `index.html`, `app.js` and `vendor/`.
- The page loads no third-party code. A strict Content-Security-Policy allows only its own scripts, styles and fetches, `referrer` is `no-referrer`, and robots are told not to index it. GitHub Pages cannot send HTTP headers, so the policy is a `<meta>` tag, which cannot set `frame-ancestors`.

## The vendored typage

`vendor/age-encryption-<version>.js` is typage bundled with esbuild, and the file next to it holds the licenses of every package in the bundle. To update typage, change its version in `package.json`, run `pnpm install` and `just vendor`, and change the import at the top of `app.js`.

The tests make their own throwaway identities and shares, with typage and with the age CLI. The age CLI test is skipped when `age` is not installed; CI installs it.
