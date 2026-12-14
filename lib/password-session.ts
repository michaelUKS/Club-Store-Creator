export const SESSION_COOKIE = "club_store_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function signingKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createSessionToken(secret: string) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const key = await signingKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(String(expires)),
  );
  return `${expires}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function isValidSession(token: string | undefined, secret: string) {
  if (!token || !secret) return false;
  const [expiresText, signatureText, extra] = token.split(".");
  if (!expiresText || !signatureText || extra !== undefined) return false;
  const expires = Number(expiresText);
  if (!Number.isSafeInteger(expires) || expires <= Math.floor(Date.now() / 1000)) return false;

  try {
    const normalized = signatureText.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const signature = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return crypto.subtle.verify(
      "HMAC",
      await signingKey(secret),
      signature,
      new TextEncoder().encode(expiresText),
    );
  } catch {
    return false;
  }
}
