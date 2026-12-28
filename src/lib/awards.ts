import { addDays, monthGrid, toDay, weekday } from "./dates";
import { everyoneClosed } from "./garden";
import { CORE, dayClosed, entryOf, type EntryMap } from "./goals";
import { isOver } from "./stats";
import type { Cheer, Circle, Counts, Member, Message, Moment } from "./types";

/** Everything the charms are judged on, for one person. Counted over all their days, including earlier rounds. */
export interface Facts {
  goals: Record<(typeof CORE)[number], number>;
  anyGoal: number;
  own: number;
  closed: number;
  best: number;
  sent: number;
  got: number;
  messages: number;
  photos: number;
  roundOfCheers: number;
  lucky: number;
  rare: number;
  overflow: number;
  comeback: number;
  early: number;
  late: number;
  weekend: number;
  month: number;
  finished: number;
}

export interface Award {
  /** Also the name of its picture in src/charms/awards. */
  id: string;
  title: string;
  how: string;
  need: number;
  have: (f: Facts) => number;
  /** Kept as a surprise until it’s earned. */
  secret?: boolean;
  /** Only possible once photos are switched on. */
  photo?: boolean;
}
export interface Shelf { title: string; awards: Award[] }

const a = (id: string, title: string, how: string, need: number, have: Award["have"], more: Partial<Award> = {}): Award => ({ id, title, how, need, have, ...more });

export const SHELVES: Shelf[] = [
  { title: "Firsts", awards: [
    a("sprout", "First petal", "Finish your first goal", 1, (f) => f.anyGoal),
    a("sun", "First full day", "Finish all four goals in a day", 1, (f) => f.closed),
    a("pompom", "Hype girl", "Send your first cheer", 1, (f) => f.sent),
    a("letter", "Hello, you", "Write to your circle", 1, (f) => f.messages),
    a("camera", "Say cheese", "Share a photo of the day", 1, (f) => f.photos, { photo: true }),
    a("key", "Just for me", "Finish a goal of your own", 1, (f) => f.own),
  ] },
  { title: "Streaks", awards: [
    a("clover3", "Three in a row", "Close 3 days in a row", 3, (f) => f.best),
    a("rainbow", "One whole week", "Close 7 days in a row", 7, (f) => f.best),
    a("butterfly", "Two weeks strong", "Close 14 days in a row", 14, (f) => f.best),
    a("gemring", "Fully committed", "Close 21 days in a row", 21, (f) => f.best),
    a("crown", "Royal thirty", "Close 30 days in a row", 30, (f) => f.best),
    a("comet", "Unstoppable", "Close 50 days in a row", 50, (f) => f.best),
    a("diamond", "Flawless", "Close 75 days in a row", 75, (f) => f.best),
  ] },
  { title: "Full days", awards: [
    a("cone", "High five", "Close 5 days", 5, (f) => f.closed),
    a("cupcake", "Double digits", "Close 10 days", 10, (f) => f.closed),
    a("bouquet", "Twenty-five", "Close 25 days", 25, (f) => f.closed),
    a("medal", "Golden fifty", "Close 50 days", 50, (f) => f.closed),
    a("swan", "Full bloom", "Close 75 days", 75, (f) => f.closed),
    a("rocket", "Over the moon", "Close 100 days", 100, (f) => f.closed),
    a("trophy", "You made it", "Reach the end of a challenge", 1, (f) => f.finished),
  ] },
  { title: "Goal by goal", awards: [
    a("lemon", "Main squeeze", "Eat well 10 days", 10, (f) => f.goals.eat),
    a("peach", "Just peachy", "Eat well 30 days", 30, (f) => f.goals.eat),
    a("shell", "Beachy", "Drink your water 10 days", 10, (f) => f.goals.water),
    a("tail", "Mermaid mode", "Drink your water 30 days", 30, (f) => f.goals.water),
    a("bolt", "Charged up", "Work out 10 days", 10, (f) => f.goals.workout),
    a("flame", "On fire", "Work out 30 days", 30, (f) => f.goals.workout),
    a("worm", "Bookworm", "Read 10 days", 10, (f) => f.goals.read),
    a("moon", "Bedtime stories", "Read 30 days", 30, (f) => f.goals.read),
    a("apple", "Teacher’s pet", "Finish your own goals 10 times", 10, (f) => f.own),
  ] },
  { title: "Your circle", awards: [
    a("sunflower", "Little sunshine", "Send 10 cheers", 10, (f) => f.sent),
    a("winged", "Guardian angel", "Send 50 cheers", 50, (f) => f.sent),
    a("teddy", "So loved", "Get 25 cheers", 25, (f) => f.got),
    a("gift", "One for everyone", "Cheer your whole circle in one day", 1, (f) => f.roundOfCheers),
    a("dome", "Something rare", "Everyone closes the same day", 1, (f) => f.rare),
    a("can", "Green thumbs", "Grow 7 rare blooms", 7, (f) => f.rare),
    a("ladybug", "Shutterbug", "Share 10 photos of the day", 10, (f) => f.photos, { photo: true }),
    a("polaroid", "Scrapbook", "Share 30 photos of the day", 30, (f) => f.photos, { photo: true }),
  ] },
  { title: "Surprises", awards: [
    a("cloud", "After the rain", "Close a day after missing a few", 1, (f) => f.comeback, { secret: true }),
    a("chick", "Early bird", "Close your day before noon", 1, (f) => f.early, { secret: true }),
    a("owl", "Night owl", "Close your day after 10 at night", 1, (f) => f.late, { secret: true }),
    a("disco", "Weekend sparkle", "Close a Saturday and its Sunday", 1, (f) => f.weekend, { secret: true }),
    a("teacup", "My cup runneth over", "Drink half again your water goal", 1, (f) => f.overflow, { secret: true }),
    a("clover4", "Lucky charm", "Cheer someone who then closes their day", 1, (f) => f.lucky, { secret: true }),
    a("cake", "Perfect month", "Close every day of a month", 1, (f) => f.month, { secret: true }),
  ] },
];
export const AWARDS = SHELVES.flatMap((s) => s.awards);
export const awardOf = (id: string) => AWARDS.find((x) => x.id === id);

interface World { entries: EntryMap; circle: Circle; members: Member[]; cheers: Cheer[]; messages: Message[]; moments: Moment[] | null; counts: Counts | null; today: string }

export function factsFor(user: string, w: World): Facts {
  const mine = Object.values(w.entries).filter((e) => e.user_id === user && e.done && e.day <= w.today);
  const goals = { eat: 0, water: 0, workout: 0, read: 0 };
  let anyGoal = 0, own = 0, overflow = 0;
  for (const e of mine) {
    if (e.goal in goals) { goals[e.goal as keyof typeof goals]++; anyGoal++; } else own++;
    if (e.goal === "water" && e.value >= w.circle.water_oz * 1.5) overflow++;
  }
  const days = [...new Set(mine.map((e) => e.day))].sort();
  const closed = days.filter((d) => dayClosed(w.entries, user, d)), has = new Set(closed);

  let best = 0, run = 0, comeback = 0, early = 0, late = 0, weekend = 0;
  closed.forEach((d, i) => {
    run = i && closed[i - 1] === addDays(d, -1) ? run + 1 : 1;
    best = Math.max(best, run);
    if (i && closed[i - 1] < addDays(d, -2)) comeback++;
    if (weekday(d) === 0 && has.has(addDays(d, -1))) weekend++;
    // Only days closed on the day itself say anything about the time.
    const at = new Date(CORE.map((g) => entryOf(w.entries, user, d, g)!.updated_at).sort().at(-1)!);
    if (toDay(at) === d) { if (at.getHours() < 12) early++; if (at.getHours() >= 22) late++; }
  });
  const month = [...new Set(closed.map((d) => d.slice(0, 7)))].filter((mo) => monthGrid(mo).every((d) => !d || has.has(d))).length;

  const sentList = w.cheers.filter((c) => c.from_user === user);
  const others = w.members.filter((m) => m.id !== user);
  const roundOfCheers = others.length < 2 ? 0 : [...new Set(sentList.map((c) => toDay(new Date(c.created_at))))].filter((d) => others.every((m) => sentList.some((c) => c.to_user === m.id && toDay(new Date(c.created_at)) === d))).length;
  const lucky = sentList.filter((c) => {
    const d = toDay(new Date(c.created_at));
    return dayClosed(w.entries, c.to_user, d) && CORE.some((g) => Date.parse(entryOf(w.entries, c.to_user, d, g)!.updated_at) > Date.parse(c.created_at));
  }).length;
  const self = w.members.find((m) => m.id === user);
  const rare = w.members.length < 2 ? 0 : closed.filter((d) => d >= (self?.joined_on ?? "") && everyoneClosed(w.entries, w.circle, w.members, d)).length;

  return {
    goals, anyGoal, own, overflow, closed: closed.length, best, comeback, early, late, weekend, month, roundOfCheers, lucky, rare,
    sent: Math.max(sentList.length, w.counts?.sent ?? 0),
    got: Math.max(w.cheers.filter((c) => c.to_user === user).length, w.counts?.got ?? 0),
    messages: Math.max(w.messages.filter((m) => m.user_id === user).length, w.counts?.messages ?? 0),
    photos: (w.moments ?? []).filter((m) => m.user_id === user).length,
    finished: isOver(w.circle, w.today) && closed.some((d) => d >= w.circle.start_date) ? 1 : 0,
  };
}

export const earnedBy = (f: Facts) => AWARDS.filter((x) => x.have(f) >= x.need).map((x) => x.id);
