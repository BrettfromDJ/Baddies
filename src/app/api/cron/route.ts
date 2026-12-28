import { timingSafeEqual } from "node:crypto";
import { diffDays, localNow } from "@/lib/dates";
import { CORE, CORE_LABEL } from "@/lib/goals";
import { admin, serverReady } from "@/lib/server/admin";
import { pushTo } from "@/lib/server/push";

export const maxDuration = 60;

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

function allowed(req: Request) {
  const want = Buffer.from(`Bearer ${process.env.CRON_SECRET?.trim()}`);
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  return Boolean(process.env.CRON_SECRET) && want.length === got.length && timingSafeEqual(want, got);
}

/** Runs every 15 minutes: evening reminders at each person's chosen time, and Sunday recaps at 9am their time. */
export async function POST(req: Request) {
  if (!allowed(req)) return new Response(null, { status: 401 });
  if (!serverReady()) return new Response(null, { status: 503 });
  const db = admin();
  const { data: people, error } = await db.from("circle_members")
    .select("user_id, circles(name, start_date, length_days), profiles(timezone, reminder_on, reminder_time, reminded_on, recapped_on)");
  if (error) return new Response(null, { status: 500 });

  await Promise.all((people ?? []).map(async (row) => {
    const p = row.profiles as unknown as { timezone: string; reminder_on: boolean; reminder_time: string; reminded_on: string | null; recapped_on: string | null };
    const c = row.circles as unknown as { name: string; start_date: string; length_days: number | null };
    let now;
    try { now = localNow(p.timezone); } catch { return; }
    const n = diffDays(now.day, c.start_date) + 1;
    /** Marks today as sent first, so overlapping runs can't send twice. */
    const claim = async (col: "reminded_on" | "recapped_on") => {
      const { data } = await db.from("profiles").update({ [col]: now.day }).eq("id", row.user_id)
        .or(`${col}.is.null,${col}.lt.${now.day}`).select("id");
      return Boolean(data?.length);
    };

    const late = minutes(now.time) - minutes(p.reminder_time);
    const running = n >= 1 && (c.length_days === null || n <= c.length_days);
    if (running && p.reminder_on && p.reminded_on !== now.day && late >= 0 && late < 60) {
      const { data: done } = await db.from("entries").select("goal").eq("user_id", row.user_id).eq("day", now.day).eq("done", true);
      const left = CORE.filter((g) => !done?.some((d) => d.goal === g));
      if (left.length && (await claim("reminded_on"))) {
        const names = left.map((g) => CORE_LABEL[g].toLowerCase());
        await pushTo([row.user_id], {
          title: left.length === 4 ? "There's still time today" : `${left.length} ${left.length === 1 ? "petal" : "petals"} to go on day ${n}`,
          body: left.length === 1 ? `Just ${names[0]} to go.` : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}.`.replace(/^./, (x) => x.toUpperCase()),
          url: "/?tab=today", tag: "reminder",
        });
      }
    }
    const nine = minutes(now.time) - 540;
    if (now.weekday === "Sun" && nine >= 0 && nine < 60 && n > 1 && p.recapped_on !== now.day && (await claim("recapped_on"))) {
      await pushTo([row.user_id], { title: "Your week in review is ready", body: `See how ${c.name} did.`, url: "/?recap=1", tag: "recap" });
    }
  }));
  return Response.json({ checked: people?.length ?? 0 });
}
