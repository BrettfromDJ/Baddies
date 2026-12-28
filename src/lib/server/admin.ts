import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "../config";

/** Full-access client. Only server routes may use it, after checking who's asking. */
export const admin = () =>
  createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

export const serverReady = () => Boolean(SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/** The signed-in person behind a request, or null. */
export async function caller(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  const { data } = await admin().auth.getUser(token);
  return data.user?.id ?? null;
}
