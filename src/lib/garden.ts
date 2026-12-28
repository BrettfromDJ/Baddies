import { addDays, diffDays } from "./dates";
import { CORE, dayClosed, entryOf, type EntryMap } from "./goals";
import type { Circle, CoreGoal, Member } from "./types";

/** The circle’s garden, worked out from everyone’s finished goals. Nothing about it is stored, so it can never be wrong. */
export const RARE = {
  heartbell: "Heartbell", starlily: "Starlily", moonpearl: "Moonpearl", sunburst: "Sunburst", candyrose: "Candy rose", blossomtree: "Blossom tree",
} as const;
export type RareKind = keyof typeof RARE;
const RARES = Object.keys(RARE) as RareKind[];

export interface Plant {
  key: string;
  kind: CoreGoal | "bud" | "bigbud" | RareKind;
  day: string;
  /** Who planted it. A rare bloom belongs to everyone. */
  user: string | null;
  goal: CoreGoal | null;
  /** When it was planted, so new ones can grow in front of you. */
  at: string;
  x: number;
  z: number;
  turn: number;
  size: number;
}
export interface GardenPlan { plants: Plant[]; radius: number; days: number; flowers: number; rares: RareKind[]; today: { x: number; z: number } }

/** A longer or open-ended challenge starts a fresh garden every 75 days. */
export const SEASON = 75;
export function seasonOf(c: Circle, today: string) {
  const n = Math.max(0, diffDays(today, c.start_date)), long = c.length_days === null || c.length_days > 100;
  const skip = long ? Math.floor(n / SEASON) * SEASON : 0;
  const total = long ? SEASON : c.length_days!;
  return { from: addDays(c.start_date, skip), days: Math.min(n - skip + 1, total), total, number: skip / SEASON + 1 };
}

/** Everyone who had joined by that day has finished all four. */
export function everyoneClosed(m: EntryMap, c: Circle, members: Member[], day: string) {
  const there = members.filter((x) => x.joined_on <= day);
  return day >= c.start_date && there.length > 0 && there.every((x) => dayClosed(m, x.id, day));
}

/** The same answer every time for the same place, so the garden looks the same on every phone. */
const chance = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Each day is a patch, winding outward from the middle like the seeds of a sunflower. Its rare bloom stands at its heart. */
export function gardenPlan(m: EntryMap, c: Circle, everyone: Member[], today: string): GardenPlan {
  const members = [...everyone].sort((a, b) => a.id.localeCompare(b.id));
  const { from, days } = seasonOf(c, today);
  const slots = members.length * CORE.length, spread = 0.46, gap = spread * Math.sqrt(slots + 3) * 0.98;
  const plants: Plant[] = [], rares = new Set<RareKind>();
  const patch = (i: number) => { const r = gap * Math.sqrt(i + 0.35), a = i * GOLDEN; return { x: r * Math.cos(a), z: r * Math.sin(a) }; };
  let flowers = 0;
  for (let i = 0; i < days; i++) {
    const day = addDays(from, i), at = patch(i);
    // Shuffled, so each patch is a mix rather than rows of one color.
    const order = Array.from({ length: slots }, (_, k) => k).sort((p, q) => chance(i + 1, p) - chance(i + 1, q));
    members.forEach((who, w) => CORE.forEach((goal, g) => {
      if (who.joined_on > day) return;
      const e = entryOf(m, who.id, day, goal);
      if (!e?.done && day !== today) return;
      const k = order[w * CORE.length + g], r = spread * Math.sqrt(k + 2.6), a = k * GOLDEN + i;
      if (e?.done) flowers++;
      plants.push({
        key: `${who.id}|${day}|${goal}`, kind: e?.done ? goal : "bud", day, user: who.id, goal, at: e?.done ? e.updated_at : "",
        x: at.x + r * Math.cos(a) + (chance(k, i) - 0.5) * 0.16, z: at.z + r * Math.sin(a) + (chance(i, k) - 0.5) * 0.16,
        turn: chance(k + 3, i) * Math.PI * 2, size: 0.72 + chance(i + 7, k) * 0.24,
      });
    }));
    const all = everyoneClosed(m, c, members, day);
    if (!all && day !== today) continue;
    const kind = RARES[(i * 5 + 2) % RARES.length];
    if (all) rares.add(kind);
    const last = members.flatMap((x) => CORE.map((g) => entryOf(m, x.id, day, g)?.updated_at ?? "")).sort().at(-1) ?? "";
    plants.push({ key: `rare|${day}`, kind: all ? kind : "bigbud", day, user: null, goal: null, at: all ? last : "", ...at, turn: chance(i, 9) * 1.2 - 0.6, size: 1 });
  }
  return { plants, radius: gap * Math.sqrt(days) + 1.1, days, flowers, rares: RARES.filter((r) => rares.has(r)), today: patch(days - 1) };
}
