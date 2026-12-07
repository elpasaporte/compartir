// Builds vendor/age-encryption-<version>.js from the pinned age-encryption
// (typage) in package.json, and writes the licenses of every package bundled
// into it next to it. The output is deterministic, so CI rebuilds it and
// fails when the committed copy differs.
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const vendor = join(root, "vendor");
const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const version = manifest.devDependencies["age-encryption"];
const name = `age-encryption-${version}`;

for (const file of await readdir(vendor)) {
  if (file.startsWith("age-encryption-")) await rm(join(vendor, file));
}

const result = await build({
  stdin: {
    contents: 'export { Decrypter } from "age-encryption";',
    resolveDir: root,
    loader: "js",
  },
  bundle: true,
  format: "esm",
  target: "es2022",
  minify: true,
  legalComments: "none",
  banner: { js: `// typage (age-encryption) ${version}, bundled by scripts/vendor.mjs. Licenses: ${name}.LICENSE.txt` },
  metafile: true,
  write: false,
});
await writeFile(join(vendor, `${name}.js`), result.outputFiles[0].contents);

// node_modules/.pnpm/<id>/node_modules/<package>/… -> node_modules/.pnpm/<id>/node_modules/<package>
const packages = new Set();
for (const input of Object.keys(result.metafile.inputs)) {
  const match = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(input);
  if (match) packages.add(match[1]);
}

const sections = [];
for (const dir of [...packages].sort()) {
  const meta = JSON.parse(await readFile(join(root, dir, "package.json"), "utf8"));
  const license = await readFile(join(root, dir, "LICENSE"), "utf8");
  sections.push(`${meta.name} ${meta.version} (${meta.license})\n\n${license.trim()}\n`);
}
await writeFile(join(vendor, `${name}.LICENSE.txt`), `${sections.join(`\n${"-".repeat(72)}\n\n`)}`);
