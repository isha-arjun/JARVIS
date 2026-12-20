import { randomBytes, createHash } from "node:crypto";
import { requireUser } from "../../_lib/auth";
import { signOAuthState } from "../../_lib/gmail";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed." });
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to JARVIS first." });

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const stateSecret = process.env.OAUTH_STATE_SECRET;
  if (!clientId || !stateSecret) return res.status(503).json({ error: "Gmail OAuth is not configured yet. Add the Google OAuth client credentials in Vercel." });

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const signed = signOAuthState(user.id, state, verifier, stateSecret);
  res.setHeader("Set-Cookie", `jarvis_gmail_oauth=${signed}; HttpOnly; Secure; SameSite=Lax; Path=/api/connections/gmail; Max-Age=600`);

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", "https://jarvis-isha.vercel.app/api/connections/gmail/callback");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email https://www.googleapis.com/auth/gmail.readonly");
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return res.status(200).json({ url: url.toString() });
}
