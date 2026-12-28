import { admin, caller, serverReady } from "@/lib/server/admin";
import { pushTo } from "@/lib/server/push";

/** Sends the notification for a cheer or message the caller just saved. Each one goes out once. */
export async function POST(req: Request) {
  if (!serverReady()) return new Response(null, { status: 503 });
  const user = await caller(req);
  if (!user) return new Response(null, { status: 401 });
  const { kind, id } = await req.json().catch(() => ({}));
  // A first notification to the phone that just turned them on, so people can see it worked.
  if (kind === "hello") {
    const result = await pushTo([user], { title: "Notifications are on 🌷", body: "You'll hear from your circle here.", url: "/", tag: "hello" });
    return Response.json(result);
  }
  if (typeof id !== "string" || (kind !== "cheer" && kind !== "message")) return new Response(null, { status: 400 });

  const db = admin();
  const { data: me } = await db.from("profiles").select("name").eq("id", user).single();
  const now = new Date().toISOString();

  if (kind === "cheer") {
    const { data: c } = await db.from("cheers").update({ notified_at: now })
      .eq("id", id).eq("from_user", user).is("notified_at", null).select("to_user, emoji, note").maybeSingle();
    if (c && me) await pushTo([c.to_user], { title: `${me.name} cheered you on ${c.emoji}`, body: c.note || "Keep going, you've got this.", url: "/?tab=circle", tag: `cheer-${id}` });
  } else {
    const { data: m } = await db.from("messages").update({ notified_at: now })
      .eq("id", id).eq("user_id", user).is("notified_at", null).select("body, circle_id").maybeSingle();
    if (m && me) {
      const { data: members } = await db.from("circle_members").select("user_id").eq("circle_id", m.circle_id).neq("user_id", user);
      await pushTo((members ?? []).map((x) => x.user_id), { title: me.name, body: m.body.slice(0, 160), url: "/?tab=chat", tag: "chat" });
    }
  }
  return new Response(null, { status: 204 });
}
