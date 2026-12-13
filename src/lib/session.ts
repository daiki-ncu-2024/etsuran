export const SESSION_COOKIE_NAME = "etsuran_session";
export const SESSION_TTL_MS = 120_000;

export type SessionRole = "admin" | "staff";

export type SessionPayload = {
  user_id: string;
  role: SessionRole;
  expires_at: number;
};

export type SessionVerifyResult =
  | { valid: true; payload: SessionPayload }
  | { valid: false; reason: "unauthenticated" | "timeout" };

export type SessionCookieOptions = {
  httpOnly: true;
  sameSite: "lax";
  path: "/";
  secure: boolean;
  maxAge?: number;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new Error("SESSION_SECRET environment variable is not set");
  }
  return secret;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(input)) {
    return null;
  }
  try {
    const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importSigningKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function isValidRole(role: unknown): role is SessionRole {
  return role === "admin" || role === "staff";
}

function isValidPayload(value: unknown): value is SessionPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.user_id === "string" &&
    record.user_id.length > 0 &&
    isValidRole(record.role) &&
    typeof record.expires_at === "number" &&
    Number.isFinite(record.expires_at)
  );
}

/**
 * Creates a signed session token: base64url(JSON payload).base64url(HMAC-SHA256 signature).
 */
export async function createSessionToken(
  userId: string,
  role: SessionRole,
  nowMs: number = Date.now(),
): Promise<string> {
  const payload: SessionPayload = {
    user_id: userId,
    role,
    expires_at: nowMs + SESSION_TTL_MS,
  };

  const payloadBytes = encoder.encode(JSON.stringify(payload));
  const payloadEncoded = bytesToBase64Url(payloadBytes);

  const key = await importSigningKey(getSessionSecret());
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadEncoded),
  );
  const signatureEncoded = bytesToBase64Url(new Uint8Array(signatureBuffer));

  return `${payloadEncoded}.${signatureEncoded}`;
}

/**
 * Verifies a signed session token and checks role validity and idle timeout.
 */
export async function verifySessionToken(
  token: string | undefined | null,
  nowMs: number = Date.now(),
): Promise<SessionVerifyResult> {
  if (!token || typeof token !== "string") {
    return { valid: false, reason: "unauthenticated" };
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: "unauthenticated" };
  }

  const [payloadEncoded, signatureEncoded] = parts;
  const signatureBytes = base64UrlToBytes(signatureEncoded);
  if (!signatureBytes) {
    return { valid: false, reason: "unauthenticated" };
  }

  const key = await importSigningKey(getSessionSecret());
  const isSignatureValid = await crypto.subtle.verify(
    "HMAC",
    key,
    signatureBytes as BufferSource,
    encoder.encode(payloadEncoded),
  );

  if (!isSignatureValid) {
    return { valid: false, reason: "unauthenticated" };
  }

  const payloadBytes = base64UrlToBytes(payloadEncoded);
  if (!payloadBytes) {
    return { valid: false, reason: "unauthenticated" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decoder.decode(payloadBytes));
  } catch {
    return { valid: false, reason: "unauthenticated" };
  }

  if (!isValidPayload(parsed)) {
    return { valid: false, reason: "unauthenticated" };
  }

  if (nowMs > parsed.expires_at) {
    return { valid: false, reason: "timeout" };
  }

  return { valid: true, payload: parsed };
}

/**
 * Extends an existing valid session payload by setting expires_at to nowMs + SESSION_TTL_MS.
 */
export async function refreshSessionToken(
  payload: SessionPayload,
  nowMs: number = Date.now(),
): Promise<string> {
  return createSessionToken(payload.user_id, payload.role, nowMs);
}

/**
 * Returns cookie attributes for setting an active session cookie.
 */
export function getSessionCookieOptions(): SessionCookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.APP_ENV === "production",
  };
}

/**
 * Returns cookie attributes for clearing the session cookie (Max-Age=0).
 */
export function getClearSessionCookieOptions(): SessionCookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.APP_ENV === "production",
    maxAge: 0,
  };
}
