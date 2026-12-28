import { admin, caller, serverReady } from "@/lib/server/admin";

/** Permanently deletes the caller's account and everything they've added. */
export async function DELETE(req: Request) {
  if (!serverReady()) return new Response(null, { status: 503 });
  const user = await caller(req);
  if (!user) return new Response(null, { status: 401 });
  const { error } = await admin().auth.admin.deleteUser(user);
  return new Response(null, { status: error ? 500 : 204 });
}
