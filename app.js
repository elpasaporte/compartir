import { Decrypter } from "./vendor/age-encryption-0.3.1.js";

/** Where the shares live, relative to this page. */
export const SHARES = "shares/";

// <id>.<identity>: 16 random bytes in lower-case hex, then an age X25519
// identity in upper case, as age-keygen prints it (bech32, so no 1, B, I or O
// after the separator).
const LINK = /^([0-9a-f]{32})\.(AGE-SECRET-KEY-1[02-9AC-HJ-NP-Z]{58})$/;

const SECTIONS = ["loading", "ready", "missing", "failed", "empty"];

/**
 * Reads a share link's fragment, with or without its leading "#".
 * Returns { id, identity }, or null when it is not a whole link.
 */
export function parseLink(fragment) {
  let text = fragment.startsWith("#") ? fragment.slice(1) : fragment;
  try {
    text = decodeURIComponent(text);
  } catch {
    return null;
  }
  const match = LINK.exec(text.trim());
  return match ? { id: match[1], identity: match[2] } : null;
}

/** The address of a share's file, next to this page. */
export function shareUrl(id, base = document.baseURI) {
  return new URL(`${SHARES}${id}.age`, base).href;
}

const $ = (id) => document.getElementById(id);

function show(section) {
  for (const id of SECTIONS) $(id).hidden = id !== section;
}

function fail(message) {
  $("failed-message").textContent = message;
  show("failed");
}

function conceal(concealed) {
  $("secret").classList.toggle("concealed", concealed);
  $("reveal").textContent = concealed ? "Reveal" : "Hide";
  $("reveal").setAttribute("aria-pressed", String(!concealed));
}

// Each open bumps this, so a slow fetch from a link opened earlier in the
// same tab cannot overwrite what a later one shows.
let current = 0;

async function open() {
  const run = ++current;
  const fragment = location.hash;
  // The key must not stay in the address bar or this tab's history entry,
  // even when the link is malformed and holds part of one.
  if (fragment) history.replaceState(null, "", location.pathname + location.search);

  $("secret").textContent = "";
  conceal(true);
  $("copy-status").textContent = "";

  if (fragment.length <= 1) {
    show("empty");
    return;
  }
  const link = parseLink(fragment);
  if (!link) {
    fail("This link is incomplete. Ask the sender for the whole link.");
    return;
  }
  show("loading");

  let response;
  try {
    response = await fetch(shareUrl(link.id), { cache: "no-store", credentials: "omit" });
  } catch {
    if (run === current) fail("Could not reach the server. Check the connection and reload.");
    return;
  }
  if (run !== current) return;
  if (response.status === 404) {
    show("missing");
    return;
  }
  if (!response.ok) {
    fail(`The server answered ${response.status}. Try again in a minute.`);
    return;
  }

  const decrypter = new Decrypter();
  decrypter.addIdentity(link.identity);
  let secret;
  try {
    secret = await decrypter.decrypt(new Uint8Array(await response.arrayBuffer()), "text");
  } catch {
    if (run === current) fail("This link's key does not open this share. Ask the sender for the whole link.");
    return;
  }
  if (run !== current) return;
  $("secret").textContent = secret;
  show("ready");
}

async function copy() {
  try {
    await navigator.clipboard.writeText($("secret").textContent);
    $("copy-status").textContent = "Copied.";
  } catch {
    $("copy-status").textContent = "This browser refused the clipboard. Reveal the secret and copy it by hand.";
  }
}

/** Wires the page and opens the link in the address bar; [signal] removes the listeners. */
export function start(signal) {
  $("reveal").addEventListener("click", () => conceal(!$("secret").classList.contains("concealed")), { signal });
  $("copy").addEventListener("click", copy, { signal });
  window.addEventListener("hashchange", open, { signal });
  return open().catch((err) => fail(`Something went wrong: ${err.message}`));
}

if (globalThis.document?.getElementById("compartir")) start();
