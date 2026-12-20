import { requireUser } from "../../_lib/auth";
import { encryptToken, GMAIL_REDIRECT_URI, verifyOAuthState } from "../../_lib/gmail";
import { getSql } from "../../_lib/db";

function clearStateCookie(res: any) {
  res.setHeader("Set-Cookie", "jarvis_gmail_oauth=; HttpOnly; Secure; SameSite=Lax; Path=/api/connections/gmail; Max-Age=0");
}

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") return res.status(405).send("Method not allowed.");
  const params = new URL(req.url, "https://jarvis-isha.vercel.app").searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const cookieHeader = String(req.headers.cookie || "");
  const tokenCookie = cookieHeader.split(";").map((part: string) => part.trim()).find((part: string) => part.startsWith("jarvis_gmail_oauth="));
  const signedState = tokenCookie?.slice("jarvis_gmail_oauth=".length) || "";
  const user = await requireUser(req);
  const stateSecret = process.env.OAUTH_STATE_SECRET;
  const verified = state && stateSecret ? verifyOAuthState(signedState, state, stateSecret) : null;
  if (!code || !state || !verified || !user || verified.userId !== user.id) {
    clearStateCookie(res);
    return res.redirect(302, "/?connections=gmail-error");
  }

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const encryptionKey = process.env.CONNECTIONS_ENCRYPTION_KEY;
    if (!clientId || !clientSecret || !encryptionKey) throw new Error("Gmail connection is not fully configured.");

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: clientId, client_secret: clientSecret,
        redirect_uri: GMAIL_REDIRECT_URI, grant_type: "authorization_code",
        code_verifier: verified.verifier
      })
    });
    const tokens = await tokenResponse.json() as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error?: string };
    if (!tokenResponse.ok || !tokens.access_token || !tokens.refresh_token) throw new Error(tokens.error || "Google did not return offline access. Reconnect and approve the requested access.");

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` }
    });
    const profile = await profileResponse.json() as { email?: string; sub?: string };
    if (!profileResponse.ok || !profile.email || !profile.sub) throw new Error("Could not verify the connected Google account.");

    const encrypted = encryptToken(tokens.refresh_token, encryptionKey);
    const sql = getSql();
    await sql`
      INSERT INTO public.user_connections
        (user_id, provider, provider_account_id, email, refresh_token_ciphertext, refresh_token_iv, refresh_token_tag, scopes, connected_at, updated_at)
      VALUES
        (${user.id}::uuid, 'google_gmail', ${profile.sub}, ${profile.email},
         ${encrypted.ciphertext}, ${encrypted.iv}, ${encrypted.tag},
         ${(tokens.scope || "").split(" ").filter(Boolean)}, now(), now())
      ON CONFLICT (user_id, provider)
      DO UPDATE SET provider_account_id = EXCLUDED.provider_account_id,
        email = EXCLUDED.email, refresh_token_ciphertext = EXCLUDED.refresh_token_ciphertext,
        refresh_token_iv = EXCLUDED.refresh_token_iv, refresh_token_tag = EXCLUDED.refresh_token_tag,
        scopes = EXCLUDED.scopes, updated_at = now()
    `;
    clearStateCookie(res);
    return res.redirect(302, "/?connections=gmail-connected");
  } catch {
    clearStateCookie(res);
    return res.redirect(302, "/?connections=gmail-error");
  }
}
