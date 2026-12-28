/** Days are plain YYYY-MM-DD strings in the person's own time zone. */

const pad = (n: number) => String(n).padStart(2, "0");

export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => toDay(new Date());

const utc = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const addDays = (day: string, n: number) => new Date(utc(day) + n * 864e5).toISOString().slice(0, 10);
export const diffDays = (a: string, b: string) => Math.round((utc(a) - utc(b)) / 864e5);
export const weekday = (day: string) => new Date(utc(day)).getUTCDay();
export const startOfWeek = (day: string) => addDays(day, -weekday(day));
export const weekOf = (day: string) => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(day), i));

export const formatDay = (day: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(utc(day)).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });

/** Weeks for a month grid, with nulls for the days outside it. month is YYYY-MM. */
export function monthGrid(month: string): (string | null)[] {
  const first = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [...Array<null>(weekday(first)).fill(null), ...Array.from({ length: count }, (_, i) => addDays(first, i))];
}
export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

export function timeAgo(iso: string, now = Date.now()) {
  const min = Math.floor((now - Date.parse(iso)) / 60000);
  if (min < 1) return "now";
  if (min < 60) return `${min}m`;
  if (min < 1440) return `${Math.floor(min / 60)}h`;
  return `${Math.floor(min / 1440)}d`;
}

/** The local day, HH:MM and weekday in a time zone. Used for reminders. */
export function localNow(timezone: string, now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone, hourCycle: "h23", weekday: "short",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(now).map((x) => [x.type, x.value]),
  );
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, weekday: p.weekday };
}
