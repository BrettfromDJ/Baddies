import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";
import { addDays, todayStr } from "./dates";
import type { Backend, Circle, Counts, Earned, Entry, Goal, Member, Moment, MomentReaction, Profile } from "./types";

const PROFILE = "id, name, color, timezone, reminder_on, reminder_time";
const CIRCLE = "id, name, invite_code, start_date, length_days, eat_goal, water_oz, workout_min, read_pages";
const GOAL = "id, user_id, title, emoji, target, unit, step, shared, archived";
const PAGE = 1000;

export function supabaseBackend(): Backend {
  const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

  /** Unwraps a response, turning any failure into a thrown error. */
  async function run<T>(q: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data as NonNullable<T>;
  }
  const uid = async () => (await db.auth.getSession()).data.session?.user.id ?? "";

  /** Asks the server to send a phone notification. The message itself is already saved, so failures are quiet. */
  async function notify(kind: "cheer" | "message" | "bloom" | "charm", id: string) {
    const token = (await db.auth.getSession()).data.session?.access_token;
    await fetch("/api/notify", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind, id }),
    }).catch(() => {});
  }

  /** Like run, but gives null when the table doesn’t exist yet, so the rest of the app works before the database is updated. */
  async function ifThere<T>(q: PromiseLike<{ data: T; error: { message: string; code: string } | null }>): Promise<T | null> {
    const { data, error } = await q;
    if (error && ["42P01", "PGRST205", "42501"].includes(error.code)) return null;
    if (error) throw new Error(error.message);
    return data;
  }
  const asMe = async () => ({ Authorization: `Bearer ${(await db.auth.getSession()).data.session?.access_token}` });

  async function loadEntries(since: string) {
    const all: Entry[] = [];
    for (let from = 0; ; from += PAGE) {
      const rows = await run(
        db.from("entries").select("user_id, day, goal, value, done, updated_at").gte("day", since)
          .order("day", { ascending: false }).order("user_id").order("goal").range(from, from + PAGE - 1),
      );
      all.push(...(rows as Entry[]));
      if (rows.length < PAGE) return all;
    }
  }

  return {
    hasSession: async () => Boolean((await db.auth.getSession()).data.session),
    sendCode: async (email) => { await run(db.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })); },
    verifyCode: async (email, token) => { await run(db.auth.verifyOtp({ email, token, type: "email" })); },
    signOut: async () => { await db.auth.signOut({ scope: "local" }); },
    deleteAccount: async () => {
      const token = (await db.auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/account", { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Couldn't delete the account");
      await db.auth.signOut({ scope: "local" });
    },

    async load() {
      const id = await uid();
      const since = addDays(todayStr(), -400);
      const [profiles, circles, rows, goals, entries, cheers, messages, reactions, moments, momentReactions, earned] = await Promise.all([
        run(db.from("profiles").select(PROFILE)),
        run(db.from("circles").select(CIRCLE)),
        run(db.from("circle_members").select("user_id, role, joined_on")),
        run(db.from("goals").select(GOAL).order("created_at")),
        loadEntries(since),
        run(db.from("cheers").select("id, from_user, to_user, emoji, note, created_at").order("created_at", { ascending: false }).limit(300)),
        run(db.from("messages").select("id, user_id, body, created_at").order("created_at", { ascending: false }).limit(200)),
        run(db.from("reactions").select("message_id, user_id, emoji").limit(PAGE)),
        ifThere(db.from("moments").select("id, user_id, day, file, goal, caption, created_at").order("created_at", { ascending: false }).limit(PAGE)),
        ifThere(db.from("moment_reactions").select("moment_id, user_id, emoji").limit(PAGE)),
        ifThere(db.from("awards").select("user_id, kind, earned_at").order("earned_at", { ascending: false }).limit(PAGE)),
      ]);
      // Once a list is too long to load whole, ask for the totals instead of counting it.
      let counts: Counts | null = null;
      if (cheers.length >= 300 || messages.length >= 200) {
        const total = async (table: string, col: string) => (await db.from(table).select("*", { count: "exact", head: true }).eq(col, id)).count ?? 0;
        const [sent, got, wrote] = await Promise.all([total("cheers", "from_user"), total("cheers", "to_user"), total("messages", "user_id")]);
        counts = { sent, got, messages: wrote };
      }
      const me = (profiles as Profile[]).find((p) => p.id === id);
      const members = rows.flatMap((r): Member[] => {
        const p = (profiles as Profile[]).find((x) => x.id === r.user_id);
        return p ? [{ id: p.id, name: p.name, color: p.color, role: r.role, joined_on: r.joined_on }] : [];
      });
      // You first, then everyone else by name.
      members.sort((a, b) => Number(b.id === id) - Number(a.id === id) || a.name.localeCompare(b.name));
      return {
        me: me ? { ...me, reminder_time: me.reminder_time.slice(0, 5) } : null,
        circle: (circles as Circle[])[0] ?? null,
        members,
        goals: (goals as Goal[]).map((g) => ({ ...g, target: Number(g.target), step: Number(g.step) })),
        entries: entries.map((e) => ({ ...e, value: Number(e.value) })),
        cheers,
        messages: [...messages].reverse(),
        reactions,
        moments: moments as Moment[] | null,
        momentReactions: (momentReactions ?? []) as MomentReaction[],
        earned: earned as Earned[] | null,
        counts,
      };
    },

    async saveProfile(p, isNew) {
      const id = await uid();
      await run(isNew ? db.from("profiles").insert({ id, ...p }) : db.from("profiles").update(p).eq("id", id));
    },
    async photos() {
      const token = (await db.auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/photo", { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(`photos ${res.status}`);
      return (await res.json()) as Record<string, string>;
    },
    async savePhoto(jpeg) {
      const token = (await db.auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/photo", { method: jpeg ? "PUT" : "DELETE", headers: { Authorization: `Bearer ${token}`, ...(jpeg && { "Content-Type": "image/jpeg" }) }, body: jpeg });
      if (!res.ok) throw new Error(`photo ${res.status}`);
      return jpeg ? ((await res.json()) as { id: string; url: string }) : { id: await uid(), url: null };
    },
    async peekCircle(code) {
      const { data, error } = await db.rpc("peek_circle", { p_code: code });
      if (error) throw new Error(error.message);
      return (data as string | null) ?? null;
    },
    createCircle: async (c) => {
      await run(db.rpc("create_circle", {
        p_name: c.name, p_start: c.start_date, p_length: c.length_days, p_eat: c.eat_goal,
        p_water: c.water_oz, p_workout: c.workout_min, p_read: c.read_pages, p_today: todayStr(),
      }));
    },
    joinCircle: async (code) => { await run(db.rpc("join_circle", { p_code: code, p_today: todayStr() })); },
    updateCircle: async (id, c) => { await run(db.from("circles").update(c).eq("id", id)); },
    leaveCircle: async () => { await run(db.rpc("leave_circle")); },
    removeMember: async (id) => { await run(db.rpc("remove_member", { p_user: id })); },
    saveEntry: async (e) => { await run(db.from("entries").upsert(e)); },
    async saveGoal({ id, user_id, ...g }, isNew) {
      await run(isNew ? db.from("goals").insert({ id, user_id, ...g }) : db.from("goals").update(g).eq("id", id));
    },
    async sendCheer({ created_at: _, ...c }, circle_id) {
      await run(db.from("cheers").insert({ ...c, circle_id }));
      void notify("cheer", c.id);
    },
    async sendMessage({ created_at: _, ...m }, circle_id) {
      await run(db.from("messages").insert({ ...m, circle_id }));
      void notify("message", m.id);
    },
    async setReaction(r, circle_id, on) {
      await run(on
        ? db.from("reactions").upsert({ ...r, circle_id })
        : db.from("reactions").delete().eq("message_id", r.message_id).eq("user_id", r.user_id));
    },
    async addMoment(m, jpeg) {
      const body = new FormData();
      body.set("photo", jpeg, "photo.jpg");
      body.set("day", m.day);
      body.set("goal", m.goal ?? "");
      body.set("caption", m.caption);
      const res = await fetch("/api/moment", { method: "POST", headers: await asMe(), body });
      if (!res.ok) throw new Error(`moment ${res.status}`);
      return (await res.json()) as Moment;
    },
    async removeMoment(id) {
      const res = await fetch(`/api/moment?id=${id}`, { method: "DELETE", headers: await asMe() });
      if (!res.ok) throw new Error(`moment ${res.status}`);
    },
    async momentUrls(files) {
      const res = await fetch(`/api/moment?files=${files.join()}`, { headers: await asMe() });
      if (!res.ok) throw new Error(`moments ${res.status}`);
      return (await res.json()) as Record<string, string>;
    },
    async setMomentReaction(r, circle_id, on) {
      await run(on
        ? db.from("moment_reactions").upsert({ ...r, circle_id })
        : db.from("moment_reactions").delete().eq("moment_id", r.moment_id).eq("user_id", r.user_id));
    },
    async saveEarned(kinds) {
      const user_id = await uid();
      await run(db.from("awards").upsert(kinds.map((kind) => ({ user_id, kind })), { onConflict: "user_id,kind", ignoreDuplicates: true }));
    },
    announceBloom: (day) => notify("bloom", day),
    announceCharms: (kinds) => notify("charm", kinds.join()),
    savePush: async (s) => { await run(db.rpc("save_push", { p_endpoint: s.endpoint, p_p256dh: s.p256dh, p_auth: s.auth })); },
    async testPush() {
      const token = (await db.auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ kind: "hello", id: "" }),
      });
      if (!res.ok) return `server ${res.status}`;
      const r = (await res.json()) as { devices: number; sent: number; problem: string };
      return r.sent ? "" : r.problem || "no phone saved";
    },
    removePush: async (endpoint) => { await run(db.from("push_subscriptions").delete().eq("endpoint", endpoint)); },

    subscribe(circleId, onChange) {
      const ch = db.channel(`circle-${circleId}`);
      for (const table of ["entries", "cheers", "messages", "reactions", "circle_members", "circles"]) {
        ch.on("postgres_changes", { event: "*", schema: "public", table }, onChange);
      }
      ch.subscribe();
      // On its own line: before the database is updated these don’t exist, and one bad table stops a whole channel.
      const extra = db.channel(`circle-extra-${circleId}`);
      for (const table of ["moments", "moment_reactions", "awards"]) extra.on("postgres_changes", { event: "*", schema: "public", table }, onChange);
      extra.subscribe();
      return () => { void db.removeChannel(ch); void db.removeChannel(extra); };
    },
  };
}
