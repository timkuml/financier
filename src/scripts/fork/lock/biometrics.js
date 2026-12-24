// Face ID / Touch ID for locked budgets, via the browser's passkeys
// (WebAuthn). Switched on per device: this device then remembers which
// passkey belongs to which budget. The system asks for face or finger and
// confirms it to the app; nothing leaves the device.
//
// A new code or password (lock.version) switches it off everywhere.

const STORAGE_KEY = "forkLockKeys";
const TIMEOUT = 60000;
const USER_VERIFIED = 0x04;

const random = (length) => crypto.getRandomValues(new Uint8Array(length));

const toText = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)));
const toBytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function save(budgetId, entry) {
  const all = load();
  if (entry) {
    all[budgetId] = entry;
  } else {
    delete all[budgetId];
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

async function available() {
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

function enabled(budgetId, lock) {
  const entry = load()[budgetId];
  return !!entry && !!lock && entry.version === lock.version;
}

async function enable(budgetId, lock, name) {
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: random(32),
      rp: { name: "Financier" },
      user: { id: random(16), name, displayName: name },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "discouraged",
      },
      attestation: "none",
      timeout: TIMEOUT,
    },
  });
  save(budgetId, {
    version: lock.version,
    credential: toText(credential.rawId),
  });
}

const disable = (budgetId) => save(budgetId, null);

// true if the system has recognized face or finger (or the device code, its
// own fallback); throws if that was cancelled. The signal closes the question.
async function check(budgetId, signal) {
  const challenge = random(32);
  const answer = await navigator.credentials.get({
    signal,
    publicKey: {
      challenge,
      allowCredentials: [
        {
          type: "public-key",
          id: toBytes(load()[budgetId].credential),
          transports: ["internal"],
        },
      ],
      userVerification: "required",
      timeout: TIMEOUT,
    },
  });
  const flags = new Uint8Array(answer.response.authenticatorData)[32];
  return (flags & USER_VERIFIED) !== 0;
}

// What the people call it on this device.
const label = () =>
  /iPhone/.test(navigator.userAgent)
    ? "Face ID"
    : /Macintosh/.test(navigator.userAgent) && !navigator.maxTouchPoints
      ? "Touch ID"
      : "Face ID / Touch ID";

export default { available, enabled, enable, disable, check, label };
