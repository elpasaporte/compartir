// End to end: a share is encrypted the way passwords-droid makes one (age v1
// binary, X25519, to a fresh identity), served from shares/<id>.age, and
// opened through app.js in the page from index.html.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Encrypter, generateIdentity, identityToRecipient } from "age-encryption";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { start } from "../app.js";

const html = await readFile(join(import.meta.dirname, "..", "index.html"), "utf8");
const SECRET = "hunter2\nuser: someone\nurl: https://example.org\n";

const hasAge = (() => {
  try {
    execFileSync("age", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

/** A share made with typage, the way AgeShare.seal makes one. */
async function typageShare(text) {
  const identity = (await generateIdentity()).toUpperCase();
  const encrypter = new Encrypter();
  encrypter.addRecipient(await identityToRecipient(identity));
  return { identity, ciphertext: await encrypter.encrypt(text) };
}

/** A share made with the age CLI: an X25519 key from age-keygen (age 1.4+ defaults to post-quantum), then age -r. */
function cliShare(text) {
  const identity = execFileSync("age-keygen", ["-pq=false"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
    .split("\n")
    .find((line) => line.startsWith("AGE-SECRET-KEY-1"));
  const recipient = execFileSync("age-keygen", ["-y"], { input: `${identity}\n`, encoding: "utf8" }).trim();
  return {
    identity,
    ciphertext: new Uint8Array(
      execFileSync("age", ["-r", recipient], { input: text, stdio: ["pipe", "pipe", "ignore"] }),
    ),
  };
}

const newId = () => randomBytes(16).toString("hex");
const visible = () => [...document.querySelectorAll("main > section")].filter((s) => !s.hidden).map((s) => s.id);

let served;
let controller;

beforeEach(() => {
  served = new Map();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => {
      const body = served.get(url);
      return body ? new Response(body) : new Response("Not Found", { status: 404 });
    }),
  );
  const page = new DOMParser().parseFromString(html, "text/html");
  document.body.innerHTML = page.body.innerHTML;
  controller = new AbortController();
});

afterEach(() => {
  controller.abort();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

async function openLink(fragment) {
  history.replaceState(null, "", `/share/#${fragment}`);
  await start(controller.signal);
}

describe("the share page", () => {
  it("decrypts a share made with typage and clears the key from the address", async () => {
    const id = newId();
    const { identity, ciphertext } = await typageShare(SECRET);
    served.set(`${location.origin}/share/shares/${id}.age`, ciphertext);

    await openLink(`${id}.${identity}`);

    expect(visible()).toEqual(["ready"]);
    expect(document.getElementById("secret").textContent).toBe(SECRET);
    expect(location.hash).toBe("");
    expect(location.href).not.toContain("AGE-SECRET-KEY");
    expect(fetch).toHaveBeenCalledWith(`${location.origin}/share/shares/${id}.age`, expect.any(Object));
    expect(String(fetch.mock.calls[0][0])).not.toContain("AGE-SECRET-KEY");
  });

  it.skipIf(!hasAge)("decrypts a share made with the age CLI", async () => {
    const id = newId();
    const { identity, ciphertext } = cliShare(SECRET);
    served.set(`${location.origin}/share/shares/${id}.age`, ciphertext);

    await openLink(`${id}.${identity}`);

    expect(visible()).toEqual(["ready"]);
    expect(document.getElementById("secret").textContent).toBe(SECRET);
  });

  it("says the share is gone when the file is missing", async () => {
    const { identity } = await typageShare(SECRET);

    await openLink(`${newId()}.${identity}`);

    expect(visible()).toEqual(["missing"]);
    expect(document.getElementById("secret").textContent).toBe("");
  });

  it("refuses a key that does not open the share", async () => {
    const id = newId();
    const { ciphertext } = await typageShare(SECRET);
    const other = await typageShare(SECRET);
    served.set(`${location.origin}/share/shares/${id}.age`, ciphertext);

    await openLink(`${id}.${other.identity}`);

    expect(visible()).toEqual(["failed"]);
    expect(document.getElementById("failed-message").textContent).toMatch(/does not open/);
  });

  it("refuses an incomplete link without fetching, and clears it too", async () => {
    await openLink(`${newId()}.AGE-SECRET-KEY-1QQQQ`);

    expect(visible()).toEqual(["failed"]);
    expect(document.getElementById("failed-message").textContent).toMatch(/incomplete/);
    expect(fetch).not.toHaveBeenCalled();
    expect(location.href).not.toContain("AGE-SECRET-KEY");
  });

  it("explains itself when opened without a link", async () => {
    history.replaceState(null, "", "/share/");
    await start(controller.signal);

    expect(visible()).toEqual(["empty"]);
  });

  it("keeps the secret blurred until Reveal, and copies it", async () => {
    const id = newId();
    const { identity, ciphertext } = await typageShare(SECRET);
    served.set(`${location.origin}/share/shares/${id}.age`, ciphertext);
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    await openLink(`${id}.${identity}`);
    const secret = document.getElementById("secret");
    const reveal = document.getElementById("reveal");

    expect(secret.classList.contains("concealed")).toBe(true);
    reveal.click();
    expect(secret.classList.contains("concealed")).toBe(false);
    expect(reveal.getAttribute("aria-pressed")).toBe("true");
    reveal.click();
    expect(secret.classList.contains("concealed")).toBe(true);

    document.getElementById("copy").click();
    await vi.waitFor(() => expect(document.getElementById("copy-status").textContent).toBe("Copied."));
    expect(writeText).toHaveBeenCalledWith(SECRET);
  });
});
