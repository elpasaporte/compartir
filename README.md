# compartir: Spanish for "to share"

![El Pasaporte logo: a passport with a key on its cover](https://raw.githubusercontent.com/elpasaporte/.github/main/brand/logo.svg)

compartir is the static page on GitHub Pages that opens the one-off share links of [pasaporte-android](https://github.com/elpasaporte/pasaporte-android). It is one of the [elpasaporte](https://github.com/elpasaporte) tools, which bring a gopass password store to every device; the browser extension is [puente](https://github.com/elpasaporte/puente), and this page uses its glass look.

## How a share works

1. The phone encrypts the secret with [age](https://age-encryption.org) (age v1 binary, X25519) to a fresh identity made for that share alone.
2. The phone commits the file to this repository as `s/<id>.age` with the message `share: add <id>`, where `<id>` is 16 random bytes in lower-case hex.
3. The phone shows the link once: `<page address>#<id>.<AGE-SECRET-KEY-1…>`, with the identity in upper case.
4. The page reads the fragment, removes it from the address bar and the tab's history, fetches `s/<id>.age` and decrypts it in the browser with a vendored copy of [typage](https://github.com/FiloSottile/typage). It shows the secret blurred, with Reveal and Copy buttons.

A browser never sends the fragment (everything after `#`) to a server, so GitHub stores and serves only ciphertext, and only the holder of the link can read the secret. When the file is gone, because the phone revoked it (`share: revoke <id>`) or it expired, the page says so.

## Set it up

1. Make your own copy of this repository (a fork, or a new public repository with these files). GitHub Pages serves public repositories on every plan.
2. In the repository's Settings → Pages, set Source to "GitHub Actions". The `pages` workflow deploys on every push to `main` and once a day.
3. Make a fine-grained personal access token that sees only this repository, with the permission "Contents: read and write". Nothing else is needed.

Then open pasaporte-android's Settings → Sharing and fill in:

| Setting            | Value                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Share page address | the Pages address with a trailing slash, for example `https://<owner>.github.io/<repository>/`, or your custom domain |
| GitHub repository  | `<owner>/<repository>`                                                                                                |
| Branch             | `main`                                                                                                                |
| Folder             | `s` (the app's default)                                                                                               |
| GitHub token       | the token from step 3 (Save, then Test to see that it may push)                                                       |

pasaporte-android builds in no address or repository: every value comes from these settings.

A new share works about a minute after it is made, once the Pages deploy finishes. A revoked share disappears after the same delay.

## Expiry

The `pages` workflow runs every day at 03:23 UTC. It deletes each share committed more than 7 days ago with the message `share: expire <id>`, then deploys. pasaporte-android stops listing a share after the same 7 days. Run `just expire <days>` to do the same by hand.

## Security model

- The repository and its site are public, so anyone can download every ciphertext. This is safe only because each share is encrypted to its own random X25519 identity. Never encrypt a share with a passphrase (`age -p`): an attacker could guess it offline.
- The page accepts only an X25519 identity in the link. It refuses passphrase files and post-quantum identities, because the phone makes neither.
- Revoking or expiring a share deletes the file from the site, not from the git history. If a link leaks, change the secret itself.
- Anyone who can push to `main` can change the page so that it steals keys from links. Give the phone's token access to this repository only, keep the repository's collaborators to yourself, and read every change to `index.html`, `app.js` and `vendor/`.
- The page loads no third-party code. A strict Content-Security-Policy allows only its own scripts, styles and fetches, `referrer` is `no-referrer`, and robots are told not to index it. GitHub Pages cannot send HTTP headers, so the policy is a `<meta>` tag, which cannot set `frame-ancestors`.

## Development

You need Node.js, pnpm (the version in `package.json`), [just](https://just.systems) and, for one test, the [age](https://github.com/FiloSottile/age) CLI 1.4 or newer.

```bash
just install       # install the pinned tools
just ci            # lint, tests, and a check that vendor/ matches the pinned typage
just test          # vitest + jsdom: the link parser and end-to-end decryption through app.js
just fmt           # format with biome
just serve         # build _site/ and serve it on http://localhost:8000
```

The tests make their own throwaway identities and shares, with typage and with the age CLI. The age CLI test is skipped when `age` is not installed; CI installs it.

`vendor/age-encryption-<version>.js` is typage bundled with esbuild, and the file next to it holds the licenses of every package in the bundle. To update typage, change its version in `package.json`, run `pnpm install` and `just vendor`, and change the import at the top of `app.js`.

## License

MIT, see [LICENSE](LICENSE). The vendored typage is BSD-3-Clause and its noble and scure dependencies are MIT; see `vendor/age-encryption-*.LICENSE.txt`.
