import { requireUser } from "../../_lib/auth";
import { getSql } from "../../_lib/db";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  const user = await requireUser(req);
  if (!user) return res.status(401).json({ error: "Sign in to JARVIS first." });
  try {
    const sql = getSql();
    await sql`DELETE FROM public.user_connections WHERE user_id = ${user.id}::uuid AND provider = 'google_gmail'`;
    return res.status(200).json({ disconnected: true });
  } catch {
    return res.status(503).json({ error: "Could not disconnect Gmail right now." });
  }
}
