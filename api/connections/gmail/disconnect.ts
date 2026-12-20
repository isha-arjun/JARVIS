import { requireUser } from "../../_lib/auth";
import { getSql } from "../../_lib/db";
import { decryptToken } from "../../_lib/gmail";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to JARVIS first." });
  try {
    const sql = getSql();
    const rows = await sql`SELECT refresh_token_ciphertext, refresh_token_iv, refresh_token_tag FROM public.user_connections WHERE user_id = ${user.id}::uuid AND provider = 'google_gmail' LIMIT 1`;
    if (rows.length && process.env.CONNECTIONS_ENCRYPTION_KEY) {
      const refreshToken = decryptToken({
        ciphertext: String(rows[0].refresh_token_ciphertext),
        iv: String(rows[0].refresh_token_iv),
        tag: String(rows[0].refresh_token_tag)
      }, process.env.CONNECTIONS_ENCRYPTION_KEY);
      try {
        await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ token: refreshToken })
        });
      } catch { /* Local credential deletion still takes priority. */ }
    }
    await sql`DELETE FROM public.user_connections WHERE user_id = ${user.id}::uuid AND provider = 'google_gmail'`;
    return res.status(200).json({ disconnected: true });
  } catch {
    return res.status(503).json({ error: "Could not disconnect Gmail right now." });
  }
}
