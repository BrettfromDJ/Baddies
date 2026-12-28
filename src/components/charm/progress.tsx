"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addMonths, formatDay, monthGrid } from "@/lib/dates";
import { CORE, CORE_LABEL, coreDone } from "@/lib/goals";
import { useApp } from "@/lib/store";
import { CharmShelf } from "../charms";
import { useProgress } from "../progress";
import { cx } from "../ui";
import { Big, Charm, DayFlower, GOAL_CHARM } from "./kit";

export function CharmProgress() {
  const { me, entries, today, setDay, setTab } = useApp();
  const { from, month, setMonth, s, run, canBack, canNext } = useProgress();
  const days = (n: number) => (n === 1 ? "day" : "days");
  const arrow = "press grid size-11 place-items-center rounded-full bg-cream disabled:!opacity-30";

  return (
    <div className="scroll-area h-full pb-10">
      <header data-top className="glow relative overflow-hidden pt-3">
        <h1 className="display title px-4 !text-ink">Your progress</h1>
        <div className="mt-3 px-3"><Big max={150} text={`${run || s.closed} ${days(run || s.closed).toUpperCase()}`} /></div>
        <p className="px-4 pt-2 font-medium">{run ? `In a row right now. ${s.closed} of ${s.days} ${days(s.days)} closed.` : `Closed so far, out of ${s.days}. Your next closed day starts a new streak.`}</p>
        <Charm of="podium" className="rise-in -mb-px mt-1 w-full" />
      </header>

      <section className="px-4 pt-7" aria-label="Calendar">
        <div className="flex items-center justify-between">
          <h2 className="display title">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</h2>
          <span className="flex gap-2">
            <button type="button" aria-label="Earlier month" disabled={!canBack} onClick={() => setMonth(addMonths(month, -1))} className={arrow}><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Later month" disabled={!canNext} onClick={() => setMonth(addMonths(month, 1))} className={arrow}><ChevronRight size={18} /></button>
          </span>
        </div>
        <div className="-mx-1 mt-3 grid grid-cols-7 text-center">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="pb-1 text-xs font-semibold text-soft" aria-hidden>{d}</span>)}
          {monthGrid(month).map((d, i) => {
            if (!d) return <span key={i} />;
            const k = coreDone(entries, me!.id, d), off = d < from || d > today;
            return (
              <button key={i} type="button" disabled={off} onClick={() => { setDay(d); setTab("today"); }} aria-label={`${formatDay(d, { month: "long", day: "numeric" })}${off ? "" : `, ${k} of 4 done`}`}
                className={cx("press relative rounded-full disabled:!opacity-100", d === today && "bg-[var(--neon)]")}><DayFlower day={d} done={k} off={off} i={i} /></button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-soft">Each flower fills in as you finish your four. Tap a day to change it.</p>
      </section>

      <CharmShelf />

      <section className="px-4 pt-10" aria-label="By goal">
        <h2 className="display title mb-2">Goal by goal</h2>
        {CORE.map((g) => (
          <div key={g} className="flex items-center gap-4 py-2">
            <span className="glow grid size-[72px] shrink-0 place-items-center rounded-[14px]"><Charm of={GOAL_CHARM[g]} className="w-[84%]" /></span>
            <div className="flex-1">
              <p className="flex items-baseline justify-between"><span className="serif text-[20px]">{CORE_LABEL[g]}</span><span className="text-sm text-soft tabular-nums">{s.goals[g]} of {s.days} {days(s.days)}</span></p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-cream-2"><div className="goal-bar h-full rounded-full" style={{ width: `${s.days ? (s.goals[g] / s.days) * 100 : 0}%` }} /></div>
            </div>
          </div>
        ))}
      </section>
      <p className="mx-4 mt-6 text-soft">Your best streak is <strong className="font-semibold text-ink">{s.best} {days(s.best)}</strong>. A missed day restarts the streak, but every closed day still counts.</p>
    </div>
  );
}
