"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { addMonths, formatDay, monthGrid } from "@/lib/dates";
import { CORE, CORE_LABEL, coreDone } from "@/lib/goals";
import { firstDayFor, isOver, lastDay, rangeStats, streak } from "@/lib/stats";
import { useApp } from "@/lib/store";
import { GoalArt } from "./art";
import { cx } from "./ui";

const BAR = { eat: "#8fb339", water: "#4fa8dc", workout: "#ef6ba1", read: "#c0603f" };

export function Progress() {
  const { me, circle, members, entries, today, setDay, setTab } = useApp();
  const c = circle!;
  const self = members.find((m) => m.id === me!.id);
  const from = self ? firstDayFor(c, self) : c.start_date;
  const to = isOver(c, today) ? lastDay(c)! : today;
  const [month, setMonth] = useState(today.slice(0, 7));
  const s = rangeStats(entries, me!.id, from, to);
  const run = streak(entries, me!.id, today);
  const canBack = month > from.slice(0, 7), canNext = month < today.slice(0, 7);
  const arrow = "press grid size-10 place-items-center rounded-full bg-forest-2 disabled:!opacity-30";

  return (
    <div className="scroll-area h-full px-5 pb-8">
      <h1 className="display pb-5 pt-3 text-[40px]">Your progress</h1>
      <section className="rounded-[28px] bg-forest p-5 text-white">
        <div className="flex">
          <div className="flex-1"><p className="font-semibold">Streak</p><p className="display mt-1 text-[60px] text-rose tabular-nums">{run}</p><p className="text-sm text-white/70">{run === 1 ? "day" : "days"} in a row</p></div>
          <div className="flex-1"><p className="font-semibold">Closed</p><p className="display mt-1 text-[60px] text-rose tabular-nums">{s.closed}</p><p className="text-sm text-white/70">of {s.days} so far</p></div>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <button type="button" aria-label="Earlier month" disabled={!canBack} onClick={() => setMonth(addMonths(month, -1))} className={arrow}><ChevronLeft size={18} /></button>
          <h2 className="font-semibold">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</h2>
          <button type="button" aria-label="Later month" disabled={!canNext} onClick={() => setMonth(addMonths(month, 1))} className={arrow}><ChevronRight size={18} /></button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1.5 text-center">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="pb-1 text-xs text-white/50" aria-hidden>{d}</span>)}
          {monthGrid(month).map((d, i) => {
            if (!d) return <span key={i} />;
            const k = coreDone(entries, me!.id, d), off = d < from || d > today;
            return (
              <button key={i} type="button" disabled={off} onClick={() => { setDay(d); setTab("today"); }} aria-label={`${formatDay(d, { month: "long", day: "numeric" })}${off ? "" : `, ${k} of 4 done`}`}
                className={cx("press relative grid aspect-square place-items-center overflow-hidden rounded-[10px] disabled:!opacity-100", off ? "border border-white/8" : "bg-forest-2", d === today && "ring-2 ring-white")}>
                {!off && k > 0 && <span className="absolute inset-x-0 bottom-0" style={{ height: `${k * 25}%`, background: k === 4 ? "var(--rose)" : "var(--forest-3)" }} />}
                <span className={cx("relative text-[13px] font-medium tabular-nums", k === 4 && !off ? "text-forest" : off ? "text-white/30" : "text-white/85")}>{Number(d.slice(8))}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-4 flex gap-5 text-xs text-white/70"><span className="flex items-center gap-2"><i className="size-3 rounded bg-rose" />Closed</span><span className="flex items-center gap-2"><i className="size-3 rounded bg-forest-3" />Partly done</span></p>
      </section>

      <section className="pt-7" aria-label="By goal">
        <h2 className="mb-1 text-[17px] font-semibold">Goal by goal</h2>
        {CORE.map((g) => (
          <div key={g} className="flex items-center gap-3.5 border-b border-line py-3.5 last:border-0">
            <GoalArt kind={g} size={40} level={0.7} />
            <div className="flex-1">
              <p className="flex justify-between"><span className="font-semibold">{CORE_LABEL[g]}</span><span className="text-sm text-soft tabular-nums">{s.goals[g]} of {s.days} days</span></p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-2"><div className="h-full rounded-full" style={{ width: `${s.days ? (s.goals[g] / s.days) * 100 : 0}%`, background: BAR[g] }} /></div>
            </div>
          </div>
        ))}
      </section>
      <p className="mt-4 rounded-[22px] bg-cream p-4 text-soft">Your best streak is <strong className="font-semibold text-ink">{s.best} {s.best === 1 ? "day" : "days"}</strong>. A missed day restarts the streak, but every closed day still counts.</p>
    </div>
  );
}
