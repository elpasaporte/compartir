# compartir

<p align="center">
  <img src=".github/assets/banner.webp" alt="compartir: a panda gives a sealed envelope to a fox who has the key" width="880">
</p>

<p align="center">
  <a href="https://github.com/elpasaporte/compartir/actions/workflows/ci.yaml"><img src="https://img.shields.io/github/actions/workflow/status/elpasaporte/compartir/ci.yaml?branch=main&style=flat-square&label=ci" alt="ci"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-6366f1?style=flat-square" alt="license"></a>
  <a href="https://elpasaporte.github.io"><img src="https://img.shields.io/badge/part_of-El_Pasaporte-312e81?style=flat-square" alt="El Pasaporte"></a>
</p>

_Compartir_ is Spanish for "to share". compartir is a small web page that opens a secret you share from [pasaporte-android](https://github.com/elpasaporte/pasaporte-android) with one person, who needs nothing but a browser.

- 🔗 **Just a link**: no account and no app for the other person.
- 🔒 **GitHub sees only ciphertext**: the key is in the part of the link after the `#`, which a browser never sends.
- 🗓️ **It goes away**: a daily workflow deletes shares older than 7 days.
- 🏠 **Yours**: it runs on your own GitHub Pages, for free.

It is part of [El Pasaporte](https://github.com/elpasaporte), the tools around one gopass password store.

```mermaid
flowchart LR
  P[your phone] -->|encrypted file| G[(your repository)]
  P -->|link with the key| F([your friend])
  F --> W[compartir in the browser]
  G --> W
  W --> T[the secret]
  classDef own fill:#6366f1,stroke:#312e81,color:#fff
  classDef store fill:#0891b2,stroke:#164e63,color:#fff
  class P,W own
  class G store
```

> [!IMPORTANT]
> Anyone who has the link can open the secret. An expired share is deleted from the page, but the encrypted file stays in the git history, so change a password that you shared when it's no longer needed. [docs/design.md](docs/design.md) has the security model.

## 🚀 Set it up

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

## 🛠️ Development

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

[MIT](LICENSE). The vendored typage is BSD-3-Clause and its noble and scure dependencies are MIT; see `vendor/age-encryption-*.LICENSE.txt`. The illustration in the banner was made with an image model.
