import { admin, caller, serverReady } from "@/lib/server/admin";
import { pushTo } from "@/lib/server/push";
import { CORE } from "@/lib/goals";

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
  if (typeof id !== "string" || !["cheer", "message", "bloom"].includes(kind)) return new Response(null, { status: 400 });

  const db = admin();
  const { data: me } = await db.from("profiles").select("name").eq("id", user).single();
  const now = new Date().toISOString();

  if (kind === "cheer") {
    const { data: c } = await db.from("cheers").update({ notified_at: now })
      .eq("id", id).eq("from_user", user).is("notified_at", null).select("to_user, emoji, note").maybeSingle();
    if (c && me) await pushTo([c.to_user], { title: `${me.name} cheered you on ${c.emoji}`, body: c.note || "Keep going, you've got this.", url: "/?tab=circle", tag: `cheer-${id}` });
  } else if (kind === "bloom") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(id) || Math.abs(Date.parse(id) - Date.now()) > 2 * 864e5) return new Response(null, { status: 400 });
    const { data: mine } = await db.from("circle_members").select("circle_id").eq("user_id", user).maybeSingle();
    if (!mine) return new Response(null, { status: 403 });
    const { data: members } = await db.from("circle_members").select("user_id").eq("circle_id", mine.circle_id).lte("joined_on", id);
    const people = (members ?? []).map((x) => x.user_id as string);
    const { count } = await db.from("entries").select("*", { count: "exact", head: true }).eq("day", id).eq("done", true).in("goal", CORE).in("user_id", people);
    if (people.length < 2 || count !== people.length * CORE.length) return new Response(null, { status: 409 });
    // Marks the day as announced first, so it can only go out once.
    const { data: c } = await db.from("circles").update({ bloomed_on: id }).eq("id", mine.circle_id).or(`bloomed_on.is.null,bloomed_on.lt.${id}`).select("name").maybeSingle();
    if (c) await pushTo(people.filter((p) => p !== user), { title: "Something rare bloomed 🌸", body: `Everyone in ${c.name} closed the day. Come see your garden.`, url: "/?garden=1", tag: "bloom" });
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
