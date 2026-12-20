import { requireUser } from "../../_lib/auth";
import { decryptToken, safeMessage } from "../../_lib/gmail";
import { getSql } from "../../_lib/db";

async function getAccessToken(refreshToken: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Google OAuth is not configured.");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" })
  });
  const data = await response.json() as { access_token?: string };
  if (!response.ok || !data.access_token) throw new Error("Gmail authorization expired. Reconnect the account.");
  return data.access_token;
}

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed." });
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to JARVIS first." });
  try {
    const sql = getSql();
    const rows = await sql`SELECT refresh_token_ciphertext, refresh_token_iv, refresh_token_tag FROM public.user_connections WHERE user_id = ${user.id}::uuid AND provider = 'google_gmail' LIMIT 1`;
    if (!rows.length) return res.status(404).json({ error: "Connect Gmail first." });
    const encryptionKey = process.env.CONNECTIONS_ENCRYPTION_KEY;
    if (!encryptionKey) throw new Error("Token encryption is not configured.");
    const refreshToken = decryptToken({
      ciphertext: String(rows[0].refresh_token_ciphertext),
      iv: String(rows[0].refresh_token_iv),
      tag: String(rows[0].refresh_token_tag)
    }, encryptionKey);
    const accessToken = await getAccessToken(refreshToken);
    const url = new URL("https://gmail.googleapis.com/gmail/v1/users/me/messages");
    url.searchParams.set("maxResults", "10");
    const query = typeof req.query?.q === "string" ? req.query.q.trim().slice(0, 200) : "";
    if (query) url.searchParams.set("q", query);
    const listResponse = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    const list = await listResponse.json() as { messages?: Array<{ id: string }>; resultSizeEstimate?: number };
    if (!listResponse.ok) return res.status(listResponse.status === 401 ? 401 : 502).json({ error: "Gmail could not return messages. Reconnect if access was revoked." });
    const messages = await Promise.all((list.messages || []).slice(0, 10).map(async item => {
      const detailUrl = new URL(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(item.id)}`);
      detailUrl.searchParams.set("format", "metadata");
      for (const header of ["From", "Subject", "Date"]) detailUrl.searchParams.append("metadataHeaders", header);
      const response = await fetch(detailUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!response.ok) return null;
      return safeMessage(await response.json());
    }));
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ messages: messages.filter(Boolean), estimatedTotal: list.resultSizeEstimate || 0 });
  } catch {
    return res.status(503).json({ error: "Could not retrieve Gmail messages. Check the connection and try again." });
  }
}
