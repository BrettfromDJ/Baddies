"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { addMonths, formatDay, monthGrid } from "@/lib/dates";
import { CORE, CORE_LABEL, coreDone } from "@/lib/goals";
import { firstDayFor, isOver, lastDay, rangeStats, streak } from "@/lib/stats";
import { useApp } from "@/lib/store";
import { GOAL_COLOR, Photo } from "./art";
import { CharmShelf } from "./charms";
import { cx } from "./ui";

/** Someone’s own numbers, and the month on show. */
export function useProgress() {
  const { me, circle, members, entries, today } = useApp();
  const c = circle!;
  const self = members.find((m) => m.id === me!.id);
  const from = self ? firstDayFor(c, self) : c.start_date;
  const to = isOver(c, today) ? lastDay(c)! : today;
  const [month, setMonth] = useState(today.slice(0, 7));
  const s = rangeStats(entries, me!.id, from, to);
  const run = streak(entries, me!.id, today);
  const canBack = month > from.slice(0, 7), canNext = month < today.slice(0, 7);
  return { from, month, setMonth, s, run, canBack, canNext };
}

export function Progress() {
  const { me, entries, today, setDay, setTab } = useApp();
  const { from, month, setMonth, s, run, canBack, canNext } = useProgress();
  const arrow = "press grid size-11 place-items-center rounded-full bg-cream disabled:!opacity-30";

  return (
    <div className="scroll-area h-full pb-8">
      <div className="page-top short px-4 pt-2">
        <Photo top of="desk" dim={0.6} className="flex flex-col gap-6 rounded-[24px] p-5 pb-[60px] text-on-photo">
          <h1 className="display hero relative text-on-photo-title">Your progress</h1>
          <div className="relative flex gap-10">
            <p><span className="display stat block">{run}</span><span className="mt-1 block text-sm font-semibold">{run === 1 ? "day" : "days"} in a row</span></p>
            <p><span className="display stat block">{s.closed}</span><span className="mt-1 block text-sm font-semibold">of {s.days} days closed</span></p>
          </div>
        </Photo>
      </div>
      <section className="page-card relative mx-6 -mt-10 rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgb(40_30_25/0.06),0_4px_16px_rgb(40_30_25/0.06)]" aria-label="Calendar">
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Earlier month" disabled={!canBack} onClick={() => setMonth(addMonths(month, -1))} className={arrow}><ChevronLeft size={18} /></button>
          <h2 className="display text-xl">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</h2>
          <button type="button" aria-label="Later month" disabled={!canNext} onClick={() => setMonth(addMonths(month, 1))} className={arrow}><ChevronRight size={18} /></button>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1.5 text-center">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="pb-1 text-xs text-soft" aria-hidden>{d}</span>)}
          {monthGrid(month).map((d, i) => {
            if (!d) return <span key={i} />;
            const k = coreDone(entries, me!.id, d), off = d < from || d > today;
            return (
              <button key={i} type="button" disabled={off} onClick={() => { setDay(d); setTab("today"); }} aria-label={`${formatDay(d, { month: "long", day: "numeric" })}${off ? "" : `, ${k} of 4 done`}`}
                className={cx("press relative grid aspect-square place-items-center overflow-hidden rounded-full disabled:!opacity-100", !off && "bg-cream", !off && k > 0 && "has-bloom", d === today && "ring-[1.5px] ring-ink ring-offset-2")}>
                {!off && k > 0 && <span className="bloom-day absolute inset-0" style={{ background: k === 4 ? "var(--pink)" : "var(--pink-2)" }} />}
                <span className={cx("relative text-[13px] tabular-nums", off ? "text-soft/60" : "font-medium")}>{Number(d.slice(8))}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-4 flex gap-5 px-1 text-xs text-soft"><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-pink" />Closed</span><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-pink-2" />Partly done</span></p>
      </section>

      <CharmShelf />

      <section className="px-4 pt-8" aria-label="By goal">
        <h2 className="display title mb-1">Goal by goal</h2>
        {CORE.map((g) => (
          <div key={g} className="flex items-center gap-3.5 border-b border-line py-3.5 last:border-0">
            <Photo of={g} dim={0} className="size-13 shrink-0 rounded-[14px]" />
            <div className="flex-1">
              <p className="flex justify-between"><span className="font-semibold">{CORE_LABEL[g]}</span><span className="text-sm text-soft tabular-nums">{s.goals[g]} of {s.days} days</span></p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-2"><div className="h-full rounded-full" style={{ width: `${s.days ? (s.goals[g] / s.days) * 100 : 0}%`, background: GOAL_COLOR[g] }} /></div>
            </div>
          </div>
        ))}
      </section>
      <p className="mx-4 mt-4 text-soft">Your best streak is <strong className="font-semibold text-ink">{s.best} {s.best === 1 ? "day" : "days"}</strong>. A missed day restarts the streak, but every closed day still counts.</p>
    </div>
  );
}
