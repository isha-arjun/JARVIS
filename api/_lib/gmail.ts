import {
  createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual
} from "node:crypto";

export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
export const GMAIL_REDIRECT_URI = "https://jarvis-isha.vercel.app/api/connections/gmail/callback";
const STATE_TTL_MS = 10 * 60 * 1000;

function keyFromBase64(value: string): Buffer {
  const key = Buffer.from(value, "base64");
  if (key.length !== 32) throw new Error("CONNECTIONS_ENCRYPTION_KEY must decode to exactly 32 bytes.");
  return key;
}

export function encryptToken(value: string, keyBase64: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFromBase64(keyBase64), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return {
    ciphertext: ciphertext.toString("base64url"),
    iv: iv.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url")
  };
}

export function decryptToken(encrypted: { ciphertext: string; iv: string; tag: string }, keyBase64: string) {
  const decipher = createDecipheriv("aes-256-gcm", keyFromBase64(keyBase64), Buffer.from(encrypted.iv, "base64url"));
  decipher.setAuthTag(Buffer.from(encrypted.tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext, "base64url")),
    decipher.final()
  ]).toString("utf8");
}

export function signOAuthState(userId: string, state: string, verifier: string, secret: string, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ userId, state, verifier, issuedAt: now })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return payload + "." + signature;
}

export function verifyOAuthState(token: string, expectedState: string, secret: string, now = Date.now()) {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  const expected = createHmac("sha256", secret).update(payload).digest();
  let actual: Buffer;
  try { actual = Buffer.from(signature, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      userId: string; state: string; verifier: string; issuedAt: number;
    };
    if (!value.userId || value.state !== expectedState || !value.verifier ||
        !Number.isFinite(value.issuedAt) || now - value.issuedAt < 0 ||
        now - value.issuedAt > STATE_TTL_MS) return null;
    return value;
  } catch { return null; }
}

export function getHeader(headers: Array<{ name?: string; value?: string }> | undefined, name: string) {
  return headers?.find(header => header.name?.toLowerCase() === name.toLowerCase())?.value || "";
}

export function safeMessage(message: any) {
  return {
    id: String(message.id || ""),
    threadId: String(message.threadId || ""),
    subject: getHeader(message.payload?.headers, "Subject").slice(0, 200),
    from: getHeader(message.payload?.headers, "From").slice(0, 200),
    date: getHeader(message.payload?.headers, "Date").slice(0, 80),
    snippet: String(message.snippet || "").slice(0, 500),
    unread: Array.isArray(message.labelIds) && message.labelIds.includes("UNREAD")
  };
}
