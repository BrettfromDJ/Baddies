import { describe, expect, it } from "vitest";
import { addDays, addMonths, diffDays, localNow, monthGrid, startOfWeek } from "./dates";
import { CORE, entryKey, type EntryMap } from "./goals";
import { dayNumber, isOver, rangeStats, streak, weeklyRecap } from "./stats";
import type { Circle, Member } from "./types";

const circle: Circle = { id: "c", name: "C", invite_code: "X", start_date: "2026-03-01", length_days: 75, eat_goal: "Eat", water_oz: 80, workout_min: 45, read_pages: 10 };
const fill = (m: EntryMap, user: string, day: string, goals: string[] = CORE) => {
  for (const goal of goals) m[entryKey(user, day, goal)] = { user_id: user, day, goal, value: goal === "water" ? 80 : 1, done: true, updated_at: "" };
};
const member = (id: string): Member => ({ id, name: id, color: "olive", role: "member", joined_on: "2026-03-01" });

describe("dates", () => {
  it("crosses months, years and clock changes", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(diffDays("2026-03-09", "2026-03-08")).toBe(1);
    expect(startOfWeek("2026-03-04")).toBe("2026-03-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });
  it("lays out a month", () => {
    const g = monthGrid("2026-04");
    expect(g.filter(Boolean)).toHaveLength(30);
    expect(g.indexOf("2026-04-01")).toBe(3);
  });
  it("knows local time elsewhere", () => {
    expect(localNow("America/Phoenix", new Date("2026-03-02T03:05:00Z"))).toEqual({ day: "2026-03-01", time: "20:05", weekday: "Sun" });
    expect(localNow("America/Phoenix", new Date("2026-03-02T07:05:00Z")).time).toBe("00:05");
  });
});

describe("challenge", () => {
  it("counts days", () => {
    expect(dayNumber(circle, "2026-03-01")).toBe(1);
    expect(isOver(circle, "2026-05-14")).toBe(false);
    expect(isOver(circle, "2026-05-15")).toBe(true);
    expect(isOver({ ...circle, length_days: null }, "2030-01-01")).toBe(false);
  });
  it("keeps a streak until today is actually over", () => {
    const m: EntryMap = {};
    fill(m, "a", "2026-03-02"); fill(m, "a", "2026-03-03");
    expect(streak(m, "a", "2026-03-04")).toBe(2);
    expect(streak(m, "a", "2026-03-05")).toBe(0);
    fill(m, "a", "2026-03-04");
    expect(streak(m, "a", "2026-03-04")).toBe(3);
  });
  it("a missed day resets the streak but not progress", () => {
    const m: EntryMap = {};
    fill(m, "a", "2026-03-01"); fill(m, "a", "2026-03-02"); fill(m, "a", "2026-03-04");
    fill(m, "a", "2026-03-03", ["eat"]);
    expect(rangeStats(m, "a", "2026-03-01", "2026-03-04")).toMatchObject({ closed: 3, best: 2, days: 4, goals: { eat: 4, read: 3 } });
  });
});

it("recap gives every person exactly one highlight", () => {
  const m: EntryMap = {};
  fill(m, "a", "2026-03-02"); fill(m, "b", "2026-03-02", ["read"]);
  const r = weeklyRecap(m, circle, ["a", "b", "c"].map(member), [], "2026-03-04");
  expect(r.awards.map((x) => x.member.id).sort()).toEqual(["a", "b", "c"]);
  expect(r).toMatchObject({ goalsDone: 5, pages: 20, waterOz: 80, fullDays: 1 });
});
