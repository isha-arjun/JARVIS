import { createRemoteJWKSet, jwtVerify } from "jose";

let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;
let cachedJwksUrl = "";

function getJwks() {
  const authUrl = process.env.NEON_AUTH_BASE_URL;
  if (!authUrl) throw new Error("NEON_AUTH_BASE_URL is not configured.");
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL || `${authUrl.replace(/\/$/, "")}/.well-known/jwks.json`;
  if (!cachedJwks || cachedJwksUrl !== jwksUrl) {
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
    cachedJwksUrl = jwksUrl;
  }
  return cachedJwks;
}

type ApiRequest = { headers: Record<string, string | string[] | undefined> };

export async function requireUser(req: ApiRequest): Promise<{ id: string; email?: string } | null> {
  const header = req.headers.authorization;
  const authorization = Array.isArray(header) ? header[0] : header;
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const authUrl = process.env.NEON_AUTH_BASE_URL;
  if (!token || !authUrl) return null;

  try {
    const origin = new URL(authUrl).origin;
    const { payload } = await jwtVerify(token, getJwks(), {
      algorithms: ["EdDSA"],
      issuer: origin,
      audience: origin
    });
    const id = payload.sub;
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || payload.role !== "authenticated" || payload.banned === true) return null;
    return { id, email: typeof payload.email === "string" ? payload.email : undefined };
  } catch {
    return null;
  }
}
