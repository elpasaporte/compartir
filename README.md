# compartir: Spanish for "to share"

![El Pasaporte logo: a passport with a key on its cover](https://raw.githubusercontent.com/elpasaporte/.github/main/brand/logo.svg)

compartir is the static page on GitHub Pages that opens the one-off share links of [pasaporte-android](https://github.com/elpasaporte/pasaporte-android). It is one of the [elpasaporte](https://github.com/elpasaporte) tools, which bring a gopass password store to every device; the browser extension is [puente](https://github.com/elpasaporte/puente), and this page uses its glass look.

The phone encrypts a secret with [age](https://age-encryption.org) to a fresh key, commits the ciphertext here as `s/<id>.age`, and shows a link that carries the key after the `#`. The page decrypts the file in the browser, so GitHub only ever sees ciphertext. A daily workflow deletes shares older than 7 days. [docs/design.md](docs/design.md) describes the share flow, the expiry and the security model.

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

## Development

You need Node.js, pnpm (the version in `package.json`), [just](https://just.systems) and, for one test, the [age](https://github.com/FiloSottile/age) CLI 1.4 or newer.

```bash
just install       # install the pinned tools
just ci            # lint, tests, and a check that vendor/ matches the pinned typage
just test          # vitest + jsdom: the link parser and end-to-end decryption through app.js
just fmt           # format with biome
just serve         # build _site/ and serve it on http://localhost:8000
```

To update the vendored typage, see [docs/design.md](docs/design.md#the-vendored-typage).

## License

MIT, see [LICENSE](LICENSE). The vendored typage is BSD-3-Clause and its noble and scure dependencies are MIT; see `vendor/age-encryption-*.LICENSE.txt`.
