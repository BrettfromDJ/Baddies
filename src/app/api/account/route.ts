import { admin, caller, serverReady } from "@/lib/server/admin";
import { removeMoments } from "@/lib/server/moments";
import { removePhoto } from "@/lib/server/photos";

/** Permanently deletes the caller's account and everything they've added. */
export async function DELETE(req: Request) {
  if (!serverReady()) return new Response(null, { status: 503 });
  const user = await caller(req);
  if (!user) return new Response(null, { status: 401 });
  // Without this the pictures would outlive the account.
  try { await removePhoto(user); await removeMoments(user); } catch { return new Response(null, { status: 500 }); }
  const { error } = await admin().auth.admin.deleteUser(user);
  return new Response(null, { status: error ? 500 : 204 });
}
