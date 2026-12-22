// Optional end-to-end encryption for the sync (fork-only).
//
// Only the browser's built-in WebCrypto is used, no custom crypto:
// - key: PBKDF2-SHA-256 (600 000 iterations, random 16-byte salt) from the
//   passphrase, 256-bit AES-GCM key
// - every record: AES-GCM with a fresh random 12-byte IV, the record id as
//   additional data (a record can't be swapped for another one on the server)
// - verifier: a known text encrypted with the key; a device checks the
//   passphrase against it before it decrypts or uploads anything.

const ITERATIONS = 600000;
const VERIFIER_TEXT = "financier-sync-verifier-v1";
const enc = new TextEncoder();
const dec = new TextDecoder();

function toB64(bytes) {
  let s = "";
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, arr.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

function fromB64(str) {
  const s = atob(str);
  const arr = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    arr[i] = s.charCodeAt(i);
  }
  return arr;
}

function available() {
  return !!(window.crypto && window.crypto.subtle);
}

function newSalt() {
  return toB64(crypto.getRandomValues(new Uint8Array(16)));
}

async function deriveKey(passphrase, saltB64, iterations = ITERATIONS) {
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  // extractable, so the device can remember the key (not the passphrase)
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: fromB64(saltB64),
      iterations,
      hash: "SHA-256",
    },
    base,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
}

async function exportKey(key) {
  return toB64(await crypto.subtle.exportKey("raw", key));
}

function importKey(rawB64) {
  return crypto.subtle.importKey(
    "raw",
    fromB64(rawB64),
    { name: "AES-GCM" },
    true,
    ["encrypt", "decrypt"],
  );
}

async function encrypt(key, text, aad) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: enc.encode(aad) },
    key,
    enc.encode(text),
  );
  const out = new Uint8Array(12 + ct.byteLength);
  out.set(iv, 0);
  out.set(new Uint8Array(ct), 12);
  return toB64(out);
}

async function decrypt(key, payload, aad) {
  const bytes = fromB64(payload);
  const pt = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: bytes.subarray(0, 12),
      additionalData: enc.encode(aad),
    },
    key,
    bytes.subarray(12),
  );
  return dec.decode(pt);
}

function makeVerifier(key) {
  return encrypt(key, VERIFIER_TEXT, "verifier");
}

async function checkVerifier(key, verifier) {
  try {
    return (await decrypt(key, verifier, "verifier")) === VERIFIER_TEXT;
  } catch {
    return false;
  }
}

export default {
  ITERATIONS,
  available,
  newSalt,
  deriveKey,
  exportKey,
  importKey,
  encrypt,
  decrypt,
  makeVerifier,
  checkVerifier,
};
