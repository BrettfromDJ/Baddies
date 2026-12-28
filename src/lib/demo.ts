import eat from "@/photos/eat.webp";
import matcha from "@/photos/matcha.webp";
import read from "@/photos/read.webp";
import workout from "@/photos/workout.webp";
import { addDays, startOfWeek, todayStr } from "./dates";
import { CORE } from "./goals";
import type { Backend, Earned, Entry, Moment, Snapshot } from "./types";

/** Sample people and history, so every screen can be tried before a database exists. Saved on the device only. */
const KEY = "baddies-demo-4";
const ME = "me";
const PHOTO = "baddies-demo-photo", MINE = "bloom-demo-moment";
const PICTURES: Record<string, string> = { eat: eat.src, matcha: matcha.src, read: read.src, workout: workout.src };

function seed(): Snapshot {
  const today = todayStr();
  const start = addDays(today, -11);
  const ago = (min: number) => new Date(Date.now() - min * 60000).toISOString();
  const entries: Entry[] = [];
  const add = (user_id: string, day: string, goal: string, value: number, done: boolean) =>
    entries.push({ user_id, day, goal, value, done, updated_at: `${day}T18:00:00.000Z` });
  const people = ["me", "maya", "jess", "nora", "ellie"];
  people.forEach((u, p) => {
    for (let i = 0; i < 11; i++) {
      const day = addDays(start, i);
      CORE.forEach((g, gi) => {
        const miss = (i * 7 + gi * 5 + p * 11) % (p === 1 ? 23 : 13) === 0;
        add(u, day, g, g === "water" ? (miss ? 48 : 80) : miss ? 0 : 1, !miss);
      });
    }
  });
  add("me", today, "eat", 1, true);
  add("me", today, "water", 32, false);
  for (const g of CORE) add("maya", today, g, g === "water" ? 80 : 1, true);
  add("jess", today, "workout", 1, true);
  add("jess", today, "read", 1, true);
  add("jess", today, "eat", 1, true);
  add("nora", today, "read", 1, true);
  add("nora", today, "water", 40, false);
  return {
    me: { id: ME, name: "Dana", color: "pink", timezone: "America/Phoenix", reminder_on: true, reminder_time: "19:30" },
    circle: { id: "demo", name: "The Sunday Table", invite_code: "DEMO2345", start_date: start, length_days: 75, eat_goal: "Eat clean, feel radiant", water_oz: 80, workout_min: 45, read_pages: 10 },
    members: [
      { id: ME, name: "Dana", color: "pink", role: "owner", joined_on: start },
      { id: "maya", name: "Maya", color: "olive", role: "member", joined_on: start },
      { id: "jess", name: "Jess", color: "blue", role: "member", joined_on: start },
      { id: "nora", name: "Nora", color: "tomato", role: "member", joined_on: start },
      { id: "ellie", name: "Ellie", color: "plum", role: "member", joined_on: start },
    ],
    goals: [
      { id: "g1", user_id: ME, title: "Morning stretch", emoji: "🌤️", target: 1, unit: "", step: 1, shared: false, archived: false },
    ],
    entries,
    moments: ([["maya", "matcha", "eat", "Green and actually good", 52, 0], ["jess", "workout", "workout", "Legs are gone", 170, 0], ["nora", "read", "read", "Chapter nine, no spoilers", 1300, 1], ["ellie", "eat", "eat", "", 1420, 1], ["maya", "read", "read", "", 1500, 1], ["jess", "matcha", "eat", "Copying Maya", 2900, 2], ["ellie", "workout", "workout", "", 3000, 2]] as const)
      .map(([user_id, file, goal, caption, min, back], i): Moment => ({ id: `p${i}`, user_id, day: addDays(today, -back), file, goal, caption, created_at: ago(min) })),
    momentReactions: [{ moment_id: "p0", user_id: "jess", emoji: "❤️" }, { moment_id: "p0", user_id: "nora", emoji: "😂" }, { moment_id: "p1", user_id: "maya", emoji: "💪" }],
    earned: [["maya", ["rainbow", "cone", "cupcake", "sun", "sprout", "camera", "pompom", "lemon"]], ["jess", ["sun", "sprout", "clover3", "bolt"]], ["nora", ["sprout", "worm", "letter"]], ["ellie", ["sprout", "letter", "sun"]]]
      .flatMap(([user_id, kinds]) => (kinds as string[]).map((kind, i): Earned => ({ user_id: user_id as string, kind, earned_at: ago(200 + i * 1500) }))),
    counts: null,
    cheers: [
      { id: "c1", from_user: "maya", to_user: ME, emoji: "🌷", note: "Eleven days! Look at you go", created_at: ago(38) },
      { id: "c2", from_user: ME, to_user: "jess", emoji: "💪", note: "", created_at: ago(95) },
      { id: "c3", from_user: "ellie", to_user: "nora", emoji: "👏", note: "Save me that book when you finish", created_at: ago(180) },
      ...["maya", "jess", "me", "nora", "maya", "ellie", "jess"].map((from_user, i) => ({ id: `w${i}`, from_user, to_user: ["nora", "me", "ellie", "maya", "jess", "me", "nora"][i], emoji: ["🌷", "💪", "❤️", "🔥", "👏", "🎉", "🌷"][i], note: "", created_at: `${addDays(startOfWeek(today), i - 7)}T18:00:00.000Z` })).reverse(),
    ],
    messages: [
      { id: "m1", user_id: "nora", body: "Okay who else is reading in the bath tonight", created_at: ago(1500) },
      { id: "m2", user_id: "jess", body: "Me, obviously", created_at: ago(1488) },
      { id: "m3", user_id: "maya", body: "Morning walk at the canal tomorrow? 7am, bring coffee", created_at: ago(130) },
      { id: "m4", user_id: "ellie", body: "I'm in!", created_at: ago(121) },
      { id: "m5", user_id: "ellie", body: "Also I finally like the green smoothie. Who am I", created_at: ago(120) },
    ],
    reactions: [
      { message_id: "m5", user_id: "maya", emoji: "😂" },
      { message_id: "m5", user_id: "jess", emoji: "😂" },
      { message_id: "m3", user_id: "nora", emoji: "❤️" },
    ],
  };
}

const dataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(b); });

export function demoBackend(): Backend {
  const read = (): { day: string; signedIn: boolean; data: Snapshot } => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // Start fresh each day so the sample always looks current.
      if (saved?.day === todayStr()) return saved;
    } catch {}
    return { day: todayStr(), signedIn: true, data: seed() };
  };
  const change = (f: (d: Snapshot) => void, signedIn = true) => {
    const s = read();
    f(s.data);
    localStorage.setItem(KEY, JSON.stringify({ ...s, signedIn }));
  };
  const empty = (d: Snapshot) => Object.assign(d, { me: null, circle: null, members: [], goals: [], entries: [], cheers: [], messages: [], reactions: [], moments: [], momentReactions: [], earned: [] });

  return {
    hasSession: async () => read().signedIn,
    sendCode: async () => {},
    verifyCode: async () => change(empty),
    signOut: async () => change(empty, false),
    deleteAccount: async () => change(empty, false),
    load: async () => read().data,
    saveProfile: async (p) => change((d) => {
      d.me = { id: ME, ...p };
      d.members = d.members.map((m) => (m.id === ME ? { ...m, name: p.name, color: p.color } : m));
    }),
    photos: async () => { const p = localStorage.getItem(PHOTO); return p ? { [ME]: p } : {} as Record<string, string>; },
    savePhoto: async (jpeg) => {
      if (!jpeg) { localStorage.removeItem(PHOTO); return { id: ME, url: null }; }
      const url = await dataUrl(jpeg);
      localStorage.setItem(PHOTO, url);
      return { id: ME, url };
    },
    peekCircle: async () => "The Sunday Table",
    createCircle: async (c) => change((d) => {
      d.circle = { id: "demo", invite_code: "DEMO2345", ...c };
      d.members = [{ id: ME, name: d.me!.name, color: d.me!.color, role: "owner", joined_on: todayStr() }];
    }),
    joinCircle: async () => change((d) => {
      const s = seed();
      const me = d.me!;
      Object.assign(d, s, { me, goals: [], earned: [], entries: s.entries.filter((e) => e.user_id !== ME) });
      d.members = s.members.map((m) =>
        m.id === ME ? { id: ME, name: me.name, color: me.color, role: "member" as const, joined_on: todayStr() } : m.id === "maya" ? { ...m, role: "owner" as const } : m);
    }),
    updateCircle: async (_id, c) => change((d) => { d.circle = { ...d.circle!, ...c }; }),
    leaveCircle: async () => change((d) => { const { me, goals } = d; empty(d); d.me = me; d.goals = goals; }),
    removeMember: async (id) => change((d) => { d.members = d.members.filter((m) => m.id !== id); }),
    saveEntry: async (e) => change((d) => {
      d.entries = [...d.entries.filter((x) => !(x.user_id === e.user_id && x.day === e.day && x.goal === e.goal)), e];
    }),
    saveGoal: async (g) => change((d) => { d.goals = d.goals.some((x) => x.id === g.id) ? d.goals.map((x) => (x.id === g.id ? g : x)) : [...d.goals, g]; }),
    sendCheer: async (c) => change((d) => { d.cheers.unshift(c); }),
    sendMessage: async (m) => change((d) => { d.messages.push(m); }),
    setReaction: async (r, _c, on) => change((d) => {
      d.reactions = d.reactions.filter((x) => !(x.message_id === r.message_id && x.user_id === r.user_id));
      if (on) d.reactions.push(r);
    }),
    async addMoment(m, jpeg) {
      const url = await dataUrl(jpeg);
      try { localStorage.setItem(MINE, url); } catch { /* too big to keep, which is fine for a sample */ }
      const saved: Moment = { id: crypto.randomUUID(), user_id: ME, file: "mine", created_at: new Date().toISOString(), ...m };
      change((d) => { d.moments = [saved, ...d.moments!.filter((x) => !(x.user_id === ME && x.day === m.day))]; });
      return saved;
    },
    removeMoment: async (id) => change((d) => { d.moments = d.moments!.filter((x) => x.id !== id); }),
    momentUrls: async (files) => Object.fromEntries(files.map((f) => [f, f === "mine" ? localStorage.getItem(MINE) ?? "" : PICTURES[f]])),
    setMomentReaction: async (r, _c, on) => change((d) => {
      d.momentReactions = d.momentReactions.filter((x) => !(x.moment_id === r.moment_id && x.user_id === r.user_id));
      if (on) d.momentReactions.push(r);
    }),
    saveEarned: async (kinds) => change((d) => { d.earned!.push(...kinds.map((kind) => ({ user_id: ME, kind, earned_at: new Date().toISOString() }))); }),
    announceBloom: async () => {},
    announceCharms: async () => {},
    savePush: async () => {},
    testPush: async () => "",
    removePush: async () => {},
    subscribe: () => () => {},
  };
}
