"use client";

import { addDays, diffDays, formatDay } from "@/lib/dates";
import { CORE, CORE_LABEL, coreDone } from "@/lib/goals";
import { dayNumber, firstDayFor, isOver, lastDay, rangeStats, streak } from "@/lib/stats";
import { useApp } from "@/lib/store";
import { colorOf, Flower, petalsOf } from "./flower";
import { rowClass } from "./ui";

/** Every day of the challenge, drawn the way it went. */
export function Progress() {
  const { me, circle, members, entries, today, setDay, setTab } = useApp();
  const c = circle!, tone = colorOf(me!.color);
  const self = members.find((m) => m.id === me!.id);
  const from = self ? firstDayFor(c, self) : c.start_date;
  const to = isOver(c, today) ? lastDay(c)! : today;
  const s = rangeStats(entries, me!.id, from, to);
  const run = streak(entries, me!.id, today);
  // An ongoing circle always has a little empty ground ahead of it.
  const total = c.length_days ?? Math.max(56, Math.ceil((diffDays(today, c.start_date) + 15) / 8) * 8);

  return (
    <div className="scroll-area h-full px-6 pb-8">
      <h1 className="display title under-bar"><span className="block pt-1.5">{s.closed} {s.closed === 1 ? "day" : "days"} in full bloom</span></h1>
      <p className="mt-1 text-soft">{dayNumber(c, today) < 1 ? "Your first day is still ahead." : run > 1 ? `${run} in a row right now. Your best is ${s.best}.` : s.best > 1 ? `Your best run is ${s.best} days.` : "Finish all four goals to fill a flower."}</p>
      <div className="-mx-1 mt-5 grid grid-cols-8" role="group" aria-label="Your days">
        {Array.from({ length: total }, (_, i) => {
          const d = addDays(c.start_date, i);
          if (d < from || d > to) return <span key={d} className="grid aspect-square place-items-center" aria-hidden><i className="size-1.5 rounded-full bg-cream-2" /></span>;
          return (
            <button key={d} type="button" onClick={() => { setDay(d); setTab("today"); }} aria-label={`${formatDay(d, { month: "long", day: "numeric" })}, ${coreDone(entries, me!.id, d)} of 4 done`} className="press grid aspect-square place-items-center p-[7%]">
              <Flower petals={petalsOf(entries, me!.id, d, c)} tone={tone} size="100%" turn={((i * 37) % 30) - 15} />
            </button>
          );
        })}
      </div>
      <section className="pt-6" aria-label="By goal">
        {CORE.map((g) => <p key={g} className={`${rowClass} !min-h-13 justify-between`}><span>{CORE_LABEL[g]}</span><span className="tabular-nums text-soft">{s.goals[g]} of {s.days} {s.days === 1 ? "day" : "days"}</span></p>)}
      </section>
      <p className="border-t border-line pt-4 text-soft">A missed day restarts your run, but every flower stays.</p>
    </div>
  );
}
