import { addDays, diffDays, weekOf } from "./dates";
import { CORE, coreDone, dayClosed, entryOf, type EntryMap } from "./goals";
import type { Cheer, Circle, Member } from "./types";

/** Which day of the challenge it is. Below 1 means it hasn't started. */
export const dayNumber = (c: Circle, day: string) => diffDays(day, c.start_date) + 1;
export const isOver = (c: Circle, day: string) => c.length_days !== null && dayNumber(c, day) > c.length_days;
export const lastDay = (c: Circle) => (c.length_days ? addDays(c.start_date, c.length_days - 1) : null);

/** The first day that counts for someone: when the challenge started, or when they joined it. */
export const firstDayFor = (c: Circle, m: Member) => (m.joined_on > c.start_date ? m.joined_on : c.start_date);

/** Closed days in a row. Today only adds to it; an unfinished today never breaks it. */
export function streak(m: EntryMap, user: string, today: string) {
  let day = dayClosed(m, user, today) ? today : addDays(today, -1);
  let n = 0;
  while (dayClosed(m, user, day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function rangeStats(m: EntryMap, user: string, from: string, to: string) {
  let closed = 0, best = 0, run = 0, days = 0;
  const goals = { eat: 0, water: 0, workout: 0, read: 0 };
  for (let d = from; d <= to; d = addDays(d, 1)) {
    days++;
    for (const g of CORE) if (entryOf(m, user, d, g)?.done) goals[g]++;
    if (dayClosed(m, user, d)) {
      closed++;
      run++;
      best = Math.max(best, run);
    } else run = 0;
  }
  return { closed, best, days, goals };
}

export interface Award { member: Member; title: string; detail: string }
export interface Recap {
  days: string[];
  goalsDone: number;
  waterOz: number;
  workouts: number;
  pages: number;
  cheers: number;
  fullDays: number;
  awards: Award[];
}

/** A week in review. Everyone gets something true and kind, and nobody is ranked last. */
export function weeklyRecap(m: EntryMap, circle: Circle, members: Member[], cheers: Cheer[], anyDay: string): Recap {
  const days = weekOf(anyDay);
  const per = members.map((member) => {
    const count = (g: string) => days.filter((d) => entryOf(m, member.id, d, g)?.done).length;
    return {
      member,
      total: days.reduce((n, d) => n + coreDone(m, member.id, d), 0),
      closed: days.filter((d) => dayClosed(m, member.id, d)).length,
      eat: count("eat"),
      workout: count("workout"),
      read: count("read"),
      water: days.reduce((n, d) => n + (entryOf(m, member.id, d, "water")?.value ?? 0), 0),
      cheers: cheers.filter((c) => c.from_user === member.id && inWeek(c.created_at, days)).length,
    };
  });
  type Row = (typeof per)[number];
  const kinds: { title: string; score: (r: Row) => number; detail: (r: Row) => string }[] = [
    { title: "Closed the most days", score: (r) => r.closed, detail: (r) => `${r.closed} full ${r.closed === 1 ? "day" : "days"}` },
    { title: "Biggest cheerleader", score: (r) => r.cheers, detail: (r) => `${r.cheers} ${r.cheers === 1 ? "cheer" : "cheers"} sent` },
    { title: "Bookworm", score: (r) => r.read, detail: (r) => `${r.read * circle.read_pages} pages read` },
    { title: "Always moving", score: (r) => r.workout, detail: (r) => `${r.workout} ${r.workout === 1 ? "workout" : "workouts"}` },
    { title: "Best hydrated", score: (r) => r.water, detail: (r) => `${r.water} oz of water` },
    { title: "Well nourished", score: (r) => r.eat, detail: (r) => `${r.eat} good eating ${r.eat === 1 ? "day" : "days"}` },
  ];
  const left = [...per];
  const awards: Award[] = [];
  for (const k of kinds) {
    const top = left.filter((r) => k.score(r) > 0).sort((a, b) => k.score(b) - k.score(a))[0];
    if (!top) continue;
    awards.push({ member: top.member, title: k.title, detail: k.detail(top) });
    left.splice(left.indexOf(top), 1);
  }
  for (const r of left) {
    awards.push({ member: r.member, title: r.total ? "Showed up" : "Fresh start ahead", detail: r.total ? `${r.total} goals done` : "A new week is waiting" });
  }
  const sum = (f: (r: Row) => number) => per.reduce((n, r) => n + f(r), 0);
  return {
    days,
    goalsDone: sum((r) => r.total),
    waterOz: sum((r) => r.water),
    workouts: sum((r) => r.workout),
    pages: sum((r) => r.read) * circle.read_pages,
    cheers: cheers.filter((c) => inWeek(c.created_at, days)).length,
    fullDays: sum((r) => r.closed),
    awards,
  };
}

function inWeek(iso: string, days: string[]) {
  const d = new Date(iso);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return day >= days[0] && day <= days[6];
}
