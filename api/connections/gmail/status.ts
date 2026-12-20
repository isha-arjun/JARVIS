import { requireUser } from "../../_lib/auth";
import { getSql } from "../../_lib/db";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed." });
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to JARVIS first." });
  try {
    const sql = getSql();
    const rows = await sql`SELECT email, connected_at FROM public.user_connections WHERE user_id = ${user.id}::uuid AND provider = 'google_gmail' LIMIT 1`;
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({
      connected: rows.length > 0,
      email: rows[0]?.email || null,
      connectedAt: rows[0]?.connected_at || null
    });
  } catch {
    return res.status(503).json({ error: "Could not load connection status." });
  }
}
