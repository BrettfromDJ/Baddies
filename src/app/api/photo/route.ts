import { admin, caller, serverReady } from "@/lib/server/admin";
import { MAX_PHOTO, photosOf, removePhoto, savePhoto } from "@/lib/server/photos";

const fail = (status: number) => new Response(null, { status });

/** Photos of everyone in the caller's circle, by person. */
export async function GET(req: Request) {
  if (!serverReady()) return fail(503);
  const user = await caller(req);
  if (!user) return fail(401);
  const db = admin();
  const { data: mine } = await db.from("circle_members").select("circle_id").eq("user_id", user).maybeSingle();
  const { data: rows } = mine ? await db.from("circle_members").select("user_id").eq("circle_id", mine.circle_id) : { data: null };
  try { return Response.json(await photosOf(rows?.map((r) => r.user_id as string) ?? [user])); } catch { return fail(500); }
}

/** Replaces the caller's photo. The body is a small JPEG the app has already cropped. */
export async function PUT(req: Request) {
  if (!serverReady()) return fail(503);
  const user = await caller(req);
  if (!user) return fail(401);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_PHOTO) return fail(413);
  const body = await req.arrayBuffer();
  if (body.byteLength > MAX_PHOTO) return fail(413);
  const [a, b, c] = new Uint8Array(body);
  if (a !== 0xff || b !== 0xd8 || c !== 0xff) return fail(415);
  try {
    return Response.json({ id: user, url: await savePhoto(user, body) });
  } catch (e) {
    console.error("photo not saved", (e as Error).message);
    return fail(500);
  }
}

export async function DELETE(req: Request) {
  if (!serverReady()) return fail(503);
  const user = await caller(req);
  if (!user) return fail(401);
  try { await removePhoto(user); return fail(204); } catch { return fail(500); }
}
