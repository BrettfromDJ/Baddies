import { admin, caller, serverReady } from "@/lib/server/admin";
import { pushTo } from "@/lib/server/push";
import { awardOf } from "@/lib/awards";
import { CORE } from "@/lib/goals";

/** Sends the notification for something the caller just did, after checking that they really did it. */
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
  if (typeof id !== "string" || !["cheer", "message", "bloom", "charm"].includes(kind)) return new Response(null, { status: 400 });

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
  } else if (kind === "charm") {
    const kinds = id.split(",").filter((k) => awardOf(k)).slice(0, 3);
    if (!kinds.length) return new Response(null, { status: 400 });
    // Only charms saved in the last few minutes. The database sets that time, not the phone.
    const [{ data: earned }, { data: mine }] = await Promise.all([
      db.from("awards").select("kind").eq("user_id", user).in("kind", kinds).gte("earned_at", new Date(Date.now() - 3 * 6e4).toISOString()),
      db.from("circle_members").select("circle_id").eq("user_id", user).maybeSingle(),
    ]);
    if (!earned?.length || !mine || !me) return new Response(null, { status: 409 });
    const { data: members } = await db.from("circle_members").select("user_id").eq("circle_id", mine.circle_id).neq("user_id", user);
    const won = kinds.filter((k) => earned.some((e) => e.kind === k)).map((k) => awardOf(k)!);
    await pushTo((members ?? []).map((x) => x.user_id), {
      title: won.length === 1 ? `${me.name} earned a charm ✨` : `${me.name} earned ${won.length} charms ✨`,
      body: won.length === 1 ? `${won[0].title}: ${won[0].how.charAt(0).toLowerCase()}${won[0].how.slice(1)}. Send a cheer!` : `${won.map((w) => w.title).join(", ")}. Send a cheer!`,
      url: "/?tab=circle", tag: `charm-${user}`,
    });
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
