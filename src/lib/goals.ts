import type { Circle, CoreGoal, Entry, Goal } from "./types";

export const CORE: CoreGoal[] = ["eat", "water", "workout", "read"];
export const WATER_STEP = 8;

/** One card on the Today screen, whether shared by the circle or personal. */
export interface GoalCard {
  key: string;
  title: string;
  hint: string;
  target: number;
  step: number;
  unit: string;
  core: CoreGoal | null;
  emoji?: string;
  goal?: Goal;
}

export function coreCards(c: Circle): GoalCard[] {
  const one = { target: 1, step: 1, unit: "" };
  return [
    { key: "eat", core: "eat", title: c.eat_goal, hint: "Nourish yourself today", ...one },
    { key: "water", core: "water", title: `Drink ${c.water_oz} oz of water`, hint: "", target: c.water_oz, step: WATER_STEP, unit: "oz" },
    { key: "workout", core: "workout", title: `${c.workout_min}-minute workout`, hint: "Any movement counts", ...one },
    { key: "read", core: "read", title: `Read ${c.read_pages} pages`, hint: "A few quiet minutes", ...one },
  ];
}

export const personalCard = (g: Goal): GoalCard => ({
  key: g.id, core: null, title: g.title, hint: g.shared ? "Shared with your circle" : "Only you can see this",
  target: g.target, step: g.step, unit: g.unit, emoji: g.emoji, goal: g,
});

export const CORE_LABEL: Record<CoreGoal, string> = { eat: "Eating", water: "Water", workout: "Workout", read: "Reading" };

export const entryKey = (user: string, day: string, goal: string) => `${user}|${day}|${goal}`;
export type EntryMap = Record<string, Entry>;

export const entryOf = (m: EntryMap, user: string, day: string, goal: string): Entry | undefined => m[entryKey(user, day, goal)];
export const coreDone = (m: EntryMap, user: string, day: string) => CORE.filter((g) => entryOf(m, user, day, g)?.done).length;
export const dayClosed = (m: EntryMap, user: string, day: string) => coreDone(m, user, day) === CORE.length;
