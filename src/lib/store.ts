import { create } from "zustand";
import { IS_DEMO } from "./config";
import { todayStr } from "./dates";
import { demoBackend } from "./demo";
import { entryKey, type EntryMap, type GoalCard } from "./goals";
import { supabaseBackend } from "./supabase";
import type { Backend, Circle, CircleDraft, Earned, Entry, Goal, Member, Message, Moment, MomentDraft, Profile, Reaction, Snapshot } from "./types";
import { everyoneClosed } from "./garden";

export type Status = "loading" | "signedOut" | "needsProfile" | "needsCircle" | "ready" | "failed";
export type Tab = "today" | "circle" | "chat" | "progress";

const CACHE = "baddies-cache-1";
const PHOTOS = "baddies-photos-1";
const OUTBOX = "baddies-outbox-1";
const URLS = "bloom-moment-urls";

let backend: Backend | null = null;
export const api = () => (backend ??= IS_DEMO ? demoBackend() : supabaseBackend());

const readJson = <T,>(key: string, fallback: T): T => {
  try { return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? fallback; } catch { return fallback; }
};
const writeJson = (key: string, v: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* full or blocked: the app still works, just without the saved copy */ }
};

interface State {
  status: Status;
  me: Profile | null;
  circle: Circle | null;
  members: Member[];
  goals: Goal[];
  entries: EntryMap;
  cheers: Snapshot["cheers"];
  messages: Message[];
  reactions: Reaction[];
  moments: Snapshot["moments"];
  momentReactions: Snapshot["momentReactions"];
  earned: Snapshot["earned"];
  counts: Snapshot["counts"];
  /** Private addresses for photos of the day, by file, and when each stops working. */
  momentUrls: Record<string, { url: string; until: number }>;
  /** Profile photos, by person. */
  photos: Record<string, string>;
  today: string;
  /** The day being viewed on the Today screen. */
  day: string;
  tab: Tab;
  readUpTo: string;
  toast: { text: string; id: number } | null;

  start(): Promise<void>;
  refresh(): Promise<void>;
  tick(): void;
  setTab(t: Tab): void;
  setDay(d: string): void;
  say(text: string): void;
  setValue(card: GoalCard, value: number): void;
  saveGoal(g: Goal): Promise<void>;
  cheer(to: string, emoji: string, note: string): Promise<void>;
  send(body: string): Promise<boolean>;
  react(messageId: string, emoji: string): void;
  shareMoment(m: MomentDraft, jpeg: Blob): Promise<void>;
  removeMoment(m: Moment): Promise<void>;
  reactMoment(id: string, emoji: string): void;
  /** Makes sure these photos can be shown. */
  needUrls(files: string[]): void;
  /** Keeps charms I’ve earned, and tells the circle about the new ones. */
  earn(kinds: string[], fresh: string[]): void;
  saveProfile(p: Omit<Profile, "id">): Promise<void>;
  /** Saves or removes my photo, and returns its address. */
  setPhoto(jpeg: Blob | null): Promise<string | null>;
  updateCircle(c: CircleDraft): Promise<void>;
  signOut(): Promise<void>;
  clear(): void;
}

let toastId = 0;
let flushing = false;
let photosAt = 0;
let photosFor = "";
/** Counts local edits, so a slower reload never overwrites something just tapped. */
let edits = 0;

const toMap = (list: Entry[]) => Object.fromEntries(list.map((e) => [entryKey(e.user_id, e.day, e.goal), e])) as EntryMap;
const blank = { me: null, circle: null, members: [], goals: [], entries: {}, cheers: [], messages: [], reactions: [], photos: {}, moments: null, momentReactions: [], earned: null, counts: null };
/** Photo addresses last a week. Ask again a day early. */
const WEEK = 6048e5, DAY = 864e5;
const asking = new Set<string>();

export const useApp = create<State>((set, get) => {
  /** Sends check-offs that haven't reached the server yet, including ones made offline. */
  async function flush() {
    if (flushing) return;
    flushing = true;
    try {
      for (;;) {
        const box = readJson<EntryMap>(OUTBOX, {});
        const key = Object.keys(box)[0];
        if (!key) break;
        await api().saveEntry(box[key]);
        const now = readJson<EntryMap>(OUTBOX, {});
        if (now[key]?.updated_at === box[key].updated_at) {
          delete now[key];
          writeJson(OUTBOX, now);
        }
      }
    } finally {
      flushing = false;
    }
  }

  /** Photos change rarely, so they load on opening, when someone joins, and every couple of minutes at most. */
  async function loadPhotos() {
    const who = get().members.map((m) => m.id).join();
    if (!who || (who === photosFor && Date.now() - photosAt < 120000)) return;
    photosAt = Date.now();
    photosFor = who;
    const before = edits;
    try {
      const photos = await api().photos();
      if (before !== edits) { photosAt = 0; return; }
      set({ photos });
      writeJson(PHOTOS, photos);
    } catch { photosAt = 0; /* initials show instead */ }
  }

  function apply(s: Snapshot) {
    const pending = readJson<EntryMap>(OUTBOX, {});
    set({ ...blank, photos: get().photos, ...s, entries: { ...toMap(s.entries), ...pending }, status: !s.me ? "needsProfile" : !s.circle ? "needsCircle" : "ready" });
  }

  return {
    status: "loading",
    ...blank,
    today: "2000-01-01",
    day: "2000-01-01",
    tab: "today",
    readUpTo: "",
    toast: null,
    momentUrls: {},

    async start() {
      const today = todayStr();
      set({ today, day: today, photos: readJson(PHOTOS, {}), momentUrls: readJson(URLS, {}), readUpTo: readJson("baddies-read", "") });
      try {
        if (!(await api().hasSession())) return set({ status: "signedOut" });
      } catch {
        return set({ status: "signedOut" });
      }
      // Show the last known state right away, then catch up.
      const cached = readJson<Snapshot | null>(CACHE, null);
      if (cached?.me && cached.circle) apply(cached);
      await get().refresh();
    },

    async refresh() {
      const before = edits;
      try {
        // Anything unsent stays queued and is laid over what loads.
        await flush().catch(() => {});
        const s = await api().load();
        if (before !== edits) return;
        writeJson(CACHE, s);
        apply(s);
        void loadPhotos();
      } catch {
        if (get().status === "loading") set({ status: "failed" });
      }
    },

    tick() {
      const now = todayStr();
      const { today, day } = get();
      if (now !== today) set({ today: now, day: day === today ? now : day });
    },

    setTab: (tab) => set({ tab }),
    setDay: (day) => set({ day }),
    say: (text) => set({ toast: { text, id: ++toastId } }),

    setValue(card, value) {
      const { me, day, entries } = get();
      if (!me) return;
      const v = Math.max(0, Math.min(100000, value));
      const e: Entry = { user_id: me.id, day, goal: card.key, value: v, done: v >= card.target, updated_at: new Date().toISOString() };
      const key = entryKey(me.id, day, card.key);
      edits++;
      set({ entries: { ...entries, [key]: e } });
      writeJson(OUTBOX, { ...readJson<EntryMap>(OUTBOX, {}), [key]: e });
      const { circle, members } = get();
      // The last goal of the last person: something rare blooms, and everyone hears about it.
      const bloomed = e.done && day === get().today && members.length > 1 && !everyoneClosed(entries, circle!, members, day) && everyoneClosed(get().entries, circle!, members, day);
      flush().then(() => { if (bloomed) void api().announceBloom(day).catch(() => {}); }).catch(() => { if (!navigator.onLine) get().say("Saved here. It'll sync when you're back online."); });
    },

    async saveGoal(g) {
      const old = get().goals;
      const isNew = !old.some((x) => x.id === g.id);
      edits++;
      set({ goals: isNew ? [...old, g] : old.map((x) => (x.id === g.id ? g : x)) });
      try { await api().saveGoal(g, isNew); } catch { set({ goals: old }); get().say("That didn't save. Try again?"); }
    },

    async cheer(to_user, emoji, note) {
      const { me, circle, cheers } = get();
      const c = { id: crypto.randomUUID(), from_user: me!.id, to_user, emoji, note, created_at: new Date().toISOString() };
      edits++;
      set({ cheers: [c, ...cheers] });
      try { await api().sendCheer(c, circle!.id); } catch {
        set((s) => ({ cheers: s.cheers.filter((x) => x.id !== c.id) }));
        get().say("Your cheer didn't send. Try again?");
      }
    },

    async send(body) {
      const { me, circle, messages } = get();
      const m = { id: crypto.randomUUID(), user_id: me!.id, body, created_at: new Date().toISOString() };
      edits++;
      set({ messages: [...messages, m] });
      try { await api().sendMessage(m, circle!.id); return true; } catch {
        set((s) => ({ messages: s.messages.filter((x) => x.id !== m.id) }));
        get().say("That message didn't send. Try again?");
        return false;
      }
    },

    react(message_id, emoji) {
      const { me, circle, reactions } = get();
      const mine = reactions.find((r) => r.message_id === message_id && r.user_id === me!.id);
      const on = mine?.emoji !== emoji;
      const r = { message_id, user_id: me!.id, emoji };
      edits++;
      set({ reactions: [...reactions.filter((x) => x !== mine), ...(on ? [r] : [])] });
      api().setReaction(r, circle!.id, on).catch(() => { set({ reactions }); get().say("That didn't save. Try again?"); });
    },

    async shareMoment(draft, jpeg) {
      const m = await api().addMoment(draft, jpeg);
      edits++;
      const url = URL.createObjectURL(jpeg);
      set((s) => ({
        moments: [m, ...(s.moments ?? []).filter((x) => !(x.user_id === m.user_id && x.day === m.day))],
        momentUrls: { ...s.momentUrls, [m.file]: { url, until: Date.now() + WEEK } },
      }));
    },
    async removeMoment(m) {
      await api().removeMoment(m.id);
      edits++;
      set((s) => ({ moments: (s.moments ?? []).filter((x) => x.id !== m.id) }));
    },
    reactMoment(moment_id, emoji) {
      const { me, circle, momentReactions } = get();
      const mine = momentReactions.find((r) => r.moment_id === moment_id && r.user_id === me!.id);
      const on = mine?.emoji !== emoji;
      const r = { moment_id, user_id: me!.id, emoji };
      edits++;
      set({ momentReactions: [...momentReactions.filter((x) => x !== mine), ...(on ? [r] : [])] });
      api().setMomentReaction(r, circle!.id, on).catch(() => { set({ momentReactions }); get().say("That didn't save. Try again?"); });
    },
    needUrls(files) {
      const have = get().momentUrls, soon = Date.now() + DAY;
      const want = files.filter((f) => !asking.has(f) && !(have[f]?.until > soon)).slice(0, 60);
      if (!want.length) return;
      want.forEach((f) => asking.add(f));
      api().momentUrls(want).then((found) => {
        const until = Date.now() + WEEK;
        const momentUrls = { ...Object.fromEntries(Object.entries(get().momentUrls).filter(([, u]) => u.until > Date.now())), ...Object.fromEntries(Object.entries(found).map(([f, url]) => [f, { url, until }])) };
        set({ momentUrls });
        writeJson(URLS, Object.fromEntries(Object.entries(momentUrls).filter(([, u]) => !u.url.startsWith("blob:") && !u.url.startsWith("data:"))));
      }, () => { /* the frame stays empty, and the next look tries again */ }).finally(() => want.forEach((f) => asking.delete(f)));
    },
    earn(kinds, fresh) {
      const { me, earned } = get();
      if (!earned) return;
      const now = new Date().toISOString();
      edits++;
      set({ earned: [...kinds.map((kind): Earned => ({ user_id: me!.id, kind, earned_at: now })), ...earned] });
      // If this fails, the next load sees they’re missing and saves them then.
      api().saveEarned(kinds).then(() => {
        // A whole batch at once is someone catching up on old days, not news.
        if (fresh.length && fresh.length <= 3) return api().announceCharms(fresh);
      }).catch(() => {});
    },

    async saveProfile(p) {
      await api().saveProfile(p, !get().me);
      await get().refresh();
    },
    async setPhoto(jpeg) {
      const { id, url } = await api().savePhoto(jpeg);
      const { [id]: _, ...rest } = get().photos;
      edits++;
      const photos = url ? { ...rest, [id]: url } : rest;
      set({ photos });
      writeJson(PHOTOS, photos);
      return url;
    },
    async updateCircle(c) {
      await api().updateCircle(get().circle!.id, c);
      await get().refresh();
    },

    async signOut() {
      try {
        const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
        if (sub) { await api().removePush(sub.endpoint); await sub.unsubscribe(); }
      } catch { /* signing out matters more */ }
      await api().signOut();
      get().clear();
    },
    clear() {
      for (const k of [CACHE, OUTBOX, PHOTOS, URLS, "baddies-read"]) localStorage.removeItem(k);
      edits++;
      photosAt = 0;
      set({ ...blank, momentUrls: {}, status: "signedOut", tab: "today", readUpTo: "", day: get().today });
    },
  };
});

export function markChatRead() {
  const { messages, readUpTo } = useApp.getState();
  const last = messages.at(-1)?.created_at ?? "";
  if (last > readUpTo) {
    writeJson("baddies-read", last);
    useApp.setState({ readUpTo: last });
  }
}
