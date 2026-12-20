type ApiRequest = { headers: Record<string, string | string[] | undefined> };

export async function requireUser(req: ApiRequest): Promise<{ id: string; email?: string } | null> {
  const authUrl = process.env.NEON_AUTH_BASE_URL || process.env.VITE_NEON_AUTH_URL;
  const cookieHeader = req.headers.cookie;
  const cookie = Array.isArray(cookieHeader) ? cookieHeader.join("; ") : cookieHeader;
  if (!authUrl || !cookie) return null;

  const response = await fetch(`${authUrl.replace(/\/$/, "")}/get-session`, {
    method: "GET",
    headers: { cookie, accept: "application/json" },
    cache: "no-store"
  });
  if (!response.ok) return null;
  const payload = await response.json() as { user?: { id?: string; email?: string }; session?: unknown } | null;
  if (!payload?.user?.id || !/^[0-9a-f-]{36}$/i.test(payload.user.id)) return null;
  return { id: payload.user.id, email: payload.user.email };
}
