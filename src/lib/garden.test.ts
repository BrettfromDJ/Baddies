import { describe, expect, it } from "vitest";
import { AWARDS, earnedBy, factsFor } from "./awards";
import { addDays } from "./dates";
import { everyoneClosed, gardenPlan } from "./garden";
import { CORE, entryKey, type EntryMap } from "./goals";
import type { Cheer, Circle, Entry, Member } from "./types";

const start = "2026-03-01";
const circle = { id: "c", name: "C", start_date: start, length_days: 75, water_oz: 64 } as Circle;
const who = (id: string, joined_on = start) => ({ id, name: id, joined_on }) as Member;
const world = (entries: Entry[], today: string, members = [who("a"), who("b")], more = {}) => ({
  entries: Object.fromEntries(entries.map((e) => [entryKey(e.user_id, e.day, e.goal), e])) as EntryMap,
  circle, members, cheers: [] as Cheer[], messages: [], moments: null, counts: null, today, ...more,
});
/** A closed day, finished at this local hour. */
const day = (user_id: string, d: string, hour = 15, value = 64): Entry[] => CORE.map((goal) => ({ user_id, day: d, goal, value, done: true, updated_at: new Date(`${d}T${String(hour).padStart(2, "0")}:00:00`).toISOString() }) as Entry);
const run = (user: string, from: string, n: number) => Array.from({ length: n }, (_, i) => day(user, addDays(from, i))).flat();

describe("garden", () => {
  it("plants a flower per finished goal, buds for what's left today, and a rare bloom when everyone closes", () => {
    const today = addDays(start, 1), w = world([...day("a", start), ...day("b", start), ...day("a", today)], today);
    const p = gardenPlan(w.entries, circle, w.members, today);
    expect(p.flowers).toBe(12);
    expect(p.plants.filter((x) => x.kind === "bud")).toHaveLength(4);
    expect(p.plants.filter((x) => x.kind === "bigbud")).toHaveLength(1);
    expect(p.rares).toHaveLength(1);
  });
  it("keeps every flower where it was planted as days go by", () => {
    const w = world(run("a", start, 5), addDays(start, 4));
    const spots = (today: string) => Object.fromEntries(gardenPlan(w.entries, circle, w.members, today).plants.filter((x) => x.kind !== "bud").map((x) => [x.key, [x.x, x.z]]));
    const early = spots(addDays(start, 4)), late = spots(addDays(start, 40));
    for (const [k, at] of Object.entries(early)) if (!k.startsWith("rare")) expect(late[k]).toEqual(at);
  });
  it("doesn't count someone against days before they joined", () => {
    const m = [who("a"), who("b", addDays(start, 1))], w = world(day("a", start), start, m);
    expect(everyoneClosed(w.entries, circle, m, start)).toBe(true);
    expect(everyoneClosed(w.entries, circle, m, addDays(start, 1))).toBe(false);
  });
  it("survives an empty garden and a challenge that never ends", () => {
    expect(gardenPlan({}, circle, [who("a")], addDays(start, -3)).flowers).toBe(0);
    const p = gardenPlan({}, { ...circle, length_days: null }, [who("a")], addDays(start, 160));
    expect(p.days).toBe(11);
  });
});

describe("charms", () => {
  const got = (w: ReturnType<typeof world>, u = "a") => earnedBy(factsFor(u, w));
  it("has a different id and title for each", () => {
    expect(new Set(AWARDS.map((a) => a.id)).size).toBe(AWARDS.length);
    expect(new Set(AWARDS.map((a) => a.title)).size).toBe(AWARDS.length);
  });
  it("gives nothing for nothing", () => expect(got(world([], start))).toEqual([]));
  it("gives the first ones on day one", () => {
    const g = got(world(day("a", start), start));
    expect(g).toEqual(expect.arrayContaining(["sprout", "sun"]));
    expect(g).not.toContain("clover3");
  });
  it("keeps the best streak after a miss, and notices the comeback", () => {
    const last = addDays(start, 20), g = got(world([...run("a", start, 7), ...day("a", addDays(start, 12))], last));
    expect(g).toEqual(expect.arrayContaining(["clover3", "rainbow", "cloud"]));
    expect(g).not.toContain("butterfly");
  });
  it("reads the time of day only from days closed that day", () => {
    expect(got(world(day("a", start, 9), start))).toContain("chick");
    expect(got(world(day("a", start, 23), start))).toContain("owl");
    const later = day("a", start, 9).map((e) => ({ ...e, updated_at: new Date(`${addDays(start, 1)}T08:00:00`).toISOString() }));
    expect(got(world(later, addDays(start, 1)))).not.toContain("chick");
  });
  it("knows a perfect month, a weekend and the finish line", () => {
    expect(got(world(run("a", start, 31), "2026-03-31"))).toEqual(expect.arrayContaining(["cake", "disco", "crown"]));
    expect(got(world(run("a", start, 30), "2026-03-30"))).not.toContain("cake");
    const full = got(world(run("a", start, 75), addDays(start, 75)));
    expect(full).toEqual(expect.arrayContaining(["diamond", "swan", "trophy"]));
  });
  it("counts cheers: lucky, a full round, and totals too long to load", () => {
    const c = (to_user: string, hour: number) => ({ id: to_user, from_user: "a", to_user, emoji: "x", created_at: new Date(`${start}T${hour}:00:00`).toISOString() }) as Cheer;
    const m = [who("a"), who("b"), who("d")], w = world(day("b", start, 15), start, m, { cheers: [c("b", 10), c("d", 11)] });
    expect(got(w)).toEqual(expect.arrayContaining(["pompom", "gift", "clover4"]));
    expect(got({ ...w, cheers: [c("b", 16)] })).not.toContain("clover4");
    expect(got({ ...w, counts: { sent: 60, got: 0, messages: 0 } as never })).toContain("winged");
  });
  it("needs the whole circle for a rare bloom", () => {
    expect(got(world(day("a", start), start))).not.toContain("dome");
    expect(got(world([...day("a", start), ...day("b", start)], start))).toContain("dome");
  });
});
