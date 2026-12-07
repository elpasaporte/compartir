import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseLink, shareUrl } from "../app.js";

const ID = "0123456789abcdef0123456789abcdef";
// A syntactically valid identity made for these tests; it opens nothing.
const KEY = "AGE-SECRET-KEY-1QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ";

describe("parseLink", () => {
  it("reads <id>.<identity> with or without the #", () => {
    expect(parseLink(`#${ID}.${KEY}`)).toEqual({ id: ID, identity: KEY });
    expect(parseLink(`${ID}.${KEY}`)).toEqual({ id: ID, identity: KEY });
  });

  it("reads a link a messenger percent-encoded or padded", () => {
    expect(parseLink(`#${ID}%2E${KEY}`)).toEqual({ id: ID, identity: KEY });
    expect(parseLink(`#${ID}.${KEY}%20`)).toEqual({ id: ID, identity: KEY });
  });

  it.each([
    ["an empty fragment", "#"],
    ["an id alone", `#${ID}`],
    ["an id with a dot and no key", `#${ID}.`],
    ["an upper-case id", `#${ID.toUpperCase()}.${KEY}`],
    ["a short id", `#${ID.slice(2)}.${KEY}`],
    ["a lower-case key", `#${ID}.${KEY.toLowerCase()}`],
    ["a truncated key", `#${ID}.${KEY.slice(0, -1)}`],
    ["a key with a letter bech32 never uses", `#${ID}.${KEY.slice(0, -1)}B`],
    ["a public key instead of an identity", `#${ID}.age1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq`],
    ["a path in place of the id", `#../${ID}.${KEY}`],
    ["broken percent-encoding", `#${ID}.${KEY}%E0%A4%A`],
  ])("refuses %s", (_, fragment) => {
    expect(parseLink(fragment)).toBeNull();
  });
});

describe("shareUrl", () => {
  it("puts the share in shares/ next to the page", () => {
    expect(shareUrl(ID, "https://example.org/share/")).toBe(`https://example.org/share/shares/${ID}.age`);
    expect(shareUrl(ID, "https://example.org/share/index.html")).toBe(`https://example.org/share/shares/${ID}.age`);
  });
});

describe("vendored typage", () => {
  it("is the version package.json pins", async () => {
    const manifest = JSON.parse(await readFile(join(import.meta.dirname, "..", "package.json"), "utf8"));
    const app = await readFile(join(import.meta.dirname, "..", "app.js"), "utf8");
    expect(app).toContain(`./vendor/age-encryption-${manifest.devDependencies["age-encryption"]}.js`);
  });
});
