import { CORE } from "@/lib/goals";
import { admin, caller, serverReady } from "@/lib/server/admin";
import { circleOf, MAX_MOMENT, momentUrls, removeMoment, saveMoment } from "@/lib/server/moments";
import { pushTo } from "@/lib/server/push";
import type { CoreGoal } from "@/lib/types";

const fail = (status: number) => new Response(null, { status });
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Private addresses for photos in the caller's circle. */
export async function GET(req: Request) {
  if (!serverReady()) return fail(503);
  const user = await caller(req);
  if (!user) return fail(401);
  const files = (new URL(req.url).searchParams.get("files") ?? "").split(",").filter((f) => UUID.test(f)).slice(0, 60);
  const circle = await circleOf(user);
  if (!files.length || !circle) return Response.json({});
  try { return Response.json(await momentUrls(circle, files), { headers: { "Cache-Control": "private, no-store" } }); } catch { return fail(500); }
}

/** Shares the caller's photo of the day, replacing the one already there. */
export async function POST(req: Request) {
  if (!serverReady()) return fail(503);
  const user = await caller(req);
  if (!user) return fail(401);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_MOMENT + 10_000) return fail(413);
  const form = await req.formData().catch(() => null);
  const photo = form?.get("photo"), day = String(form?.get("day") ?? ""), goal = String(form?.get("goal") ?? ""), caption = String(form?.get("caption") ?? "").trim();
  if (!(photo instanceof Blob)) return fail(400);
  if (photo.size > MAX_MOMENT) return fail(413);
  // Someone's "today" can be a day either side of the server's.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !(Math.abs(Date.parse(day) - Date.now()) < 2 * 864e5)) return fail(400);
  if ((goal && !CORE.includes(goal as CoreGoal)) || caption.length > 140) return fail(400);
  const jpeg = await photo.arrayBuffer();
  const [a, b, c] = new Uint8Array(jpeg);
  if (a !== 0xff || b !== 0xd8 || c !== 0xff) return fail(415);
  const circle = await circleOf(user);
  if (!circle) return fail(403);
  try {
    const { moment, isNew } = await saveMoment(user, circle, { day, goal: (goal || null) as CoreGoal | null, caption }, jpeg);
    if (isNew) {
      const db = admin();
      const [{ data: me }, { data: others }] = await Promise.all([
        db.from("profiles").select("name").eq("id", user).single(),
        db.from("circle_members").select("user_id").eq("circle_id", circle).neq("user_id", user),
      ]);
      // The photo is already shared, so a failed notification doesn't matter.
      await pushTo((others ?? []).map((x) => x.user_id), { title: `${me?.name ?? "Someone"} shared a photo 📷`, body: caption || "See their photo of the day.", url: "/?tab=today", tag: `photo-${user}` }).catch(() => {});
    }
    return Response.json(moment);
  } catch (e) {
    console.error("moment not saved", (e as Error).message);
    return fail(500);
  }
}

export async function DELETE(req: Request) {
  if (!serverReady()) return fail(503);
  const user = await caller(req);
  if (!user) return fail(401);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return fail(400);
  try { await removeMoment(user, id); return fail(204); } catch { return fail(500); }
}
