"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight, Pencil, Plus, Smartphone, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { APP_NAME } from "@/lib/config";
import { formatDay, weekOf } from "@/lib/dates";
import { isInstalled, shareInvite } from "@/lib/device";
import { coreCards, coreDone, entryOf, personalCard, type GoalCard } from "@/lib/goals";
import { dayNumber, firstDayFor, isOver, lastDay } from "@/lib/stats";
import { useApp } from "@/lib/store";
import type { Goal, Member } from "@/lib/types";
import { GoalArt, Mark, Petals } from "./art";
import { CountSheet, GoalSheet, InstallSheet, MemberSheet, plural } from "./sheets";
import { Avatar, cx, RingAvatar } from "./ui";

const FILL = { eat: "#4a6a08", water: "#1b73a8", workout: "#b8336f", read: "#64291f" };
const PERSONAL_FILL = "#5b3a86";

export function Today({ openSettings, openRecap }: { openSettings: () => void; openRecap: () => void }) {
  const { me, circle, members, goals, entries, today, day, setDay, setTab } = useApp();
  const [member, setMember] = useState<Member | null>(null);
  const [count, setCount] = useState<GoalCard | null>(null);
  const [edit, setEdit] = useState<{ open: boolean; goal: Goal | null }>({ open: false, goal: null });
  const [install, setInstall] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  useEffect(() => { setShowInstall(!isInstalled() && !localStorage.getItem("baddies-install-hidden")); }, []);

  const mine = me!.id, c = circle!;
  const self = members.find((m) => m.id === mine);
  const done = coreDone(entries, mine, day);
  const n = dayNumber(c, day);
  const over = isOver(c, today);

  // Petals only when a tap finishes the day, not when opening a day that's already closed.
  const [party, setParty] = useState(0);
  const last = useRef({ day, done });
  useEffect(() => {
    if (last.current.day === day && last.current.done === 3 && done === 4) setParty((p) => p + 1);
    last.current = { day, done };
  }, [day, done]);
  useEffect(() => {
    if (!party) return;
    const t = setTimeout(() => setParty(0), 4800);
    return () => clearTimeout(t);
  }, [party]);

  const personal = goals.filter((g) => g.user_id === mine && !g.archived).map(personalCard);
  const closedToday = members.filter((m) => m.id !== mine && coreDone(entries, m.id, today) === 4);
  const firstDay = self ? firstDayFor(c, self) : c.start_date;

  return (
    <div className="scroll-area h-full pb-8">
      <header className="flex items-center justify-between px-5 pb-4 pt-3">
        <div>
          <h1 className="display text-[40px]">
            {n < 1 ? <>Starts {formatDay(c.start_date, { weekday: "long" })}</> : over && day === today ? <>You made it</> : <>Day {n}{c.length_days && <span className="text-soft/55"> of {c.length_days}</span>}</>}
          </h1>
          {day !== today && (
            <p className="mt-1 text-soft">{formatDay(day, { weekday: "long", month: "long", day: "numeric" })} <button type="button" className="ml-1 font-semibold text-blue" onClick={() => setDay(today)}>Back to today</button></p>
          )}
        </div>
        <button type="button" onClick={openSettings} aria-label="Your profile and settings" className="press rounded-full"><Avatar name={me!.name} color={me!.color} size={44} /></button>
      </header>

      <div className="grid grid-cols-7 gap-2 px-5" role="group" aria-label="This week">
        {weekOf(day).map((d) => {
          const k = coreDone(entries, mine, d);
          const off = d > today || d < firstDay;
          return (
            <button key={d} type="button" disabled={off} onClick={() => setDay(d)} aria-pressed={d === day}
              aria-label={`${formatDay(d, { weekday: "long", month: "long", day: "numeric" })}${off ? "" : `, ${k} of 4 done`}`} className="press flex flex-col items-center gap-1.5 disabled:!opacity-100">
              <span className={cx("text-xs", d === today ? "font-bold text-ink" : "text-soft")}>{formatDay(d, { weekday: "narrow" })}</span>
              <span className={cx("relative grid aspect-square w-full place-items-center overflow-hidden rounded-[13px]", off ? "border border-line" : "bg-cream", d === day && "ring-2 ring-ink ring-offset-2")}>
                {!off && <span className="absolute inset-x-0 bottom-0 transition-[height] duration-500" style={{ height: `${k * 25}%`, background: k === 4 ? "var(--forest)" : "#dfe8bd" }} />}
                <span className={cx("display relative text-[21px] tabular-nums", k === 4 && !off ? "text-rose" : off ? "text-soft/50" : "text-ink")}>{Number(d.slice(8))}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="no-bar mt-5 flex gap-3.5 overflow-x-auto px-5 pb-1">
        {members.map((m) => (
          <button key={m.id} type="button" onClick={() => (m.id === mine ? openSettings() : setMember(m))} className="press flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <RingAvatar name={m.name} color={m.color} done={coreDone(entries, m.id, today)} size={68} />
            <span className="w-full truncate text-center text-[13px] font-medium">{m.id === mine ? "You" : m.name}</span>
            <span className="sr-only">{coreDone(entries, m.id, today)} of 4 done today</span>
          </button>
        ))}
        <button type="button" onClick={() => void shareInvite()} className="press flex w-[68px] shrink-0 flex-col items-center gap-1.5">
          <span className="grid size-[68px] place-items-center rounded-full border-[1.5px] border-dashed border-ink/30"><Plus size={22} /></span>
          <span className="text-[13px] text-soft">Invite</span>
        </button>
      </div>

      {over && day === today && (
        <button type="button" onClick={openRecap} className="press mx-5 mt-5 flex w-[calc(100%-40px)] items-center gap-4 rounded-[24px] bg-forest p-5 text-left text-white">
          <Mark size={48} center="#07291f" />
          <span className="flex-1"><span className="display block text-[24px] text-rose">{plural(c.length_days ?? 0, "day")}, together</span><span className="text-sm text-white/75">Finished {formatDay(lastDay(c)!, { month: "long", day: "numeric" })}. Look back, or start a new round from the Circle tab.</span></span>
        </button>
      )}

      <section className="px-5 pt-6" aria-label="Shared goals">
        <AnimatePresence mode="popLayout" initial={false}>
          {done === 4 ? (
            <motion.div key="closed" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", bounce: 0.25, duration: 0.6 }} className="mb-3 flex items-center gap-4 rounded-[24px] bg-forest p-5 text-white">
              <Mark size={52} center="#07291f" />
              <div className="flex-1">
                <h2 className="display text-[27px] text-rose">{n >= 1 ? `Day ${n} is closed` : "All done"}</h2>
                <p className="mt-0.5 text-sm text-white/75">{day !== today ? "All four goals, done." : closedToday.length ? `${closedToday.map((m) => m.name).join(" and ")} finished too.` : "You're the first one today."}</p>
              </div>
              {members.length > 1 && <button type="button" onClick={() => setTab("circle")} aria-label="Cheer on your circle" className="press grid size-11 place-items-center rounded-full bg-white/12"><ChevronRight size={20} /></button>}
            </motion.div>
          ) : (
            <motion.div key="open" exit={{ opacity: 0 }} className="mb-3 flex items-baseline justify-between">
              <h2 className="text-[17px] font-semibold">{done === 0 ? "Four to close the day" : `${4 - done} left to close the day`}</h2>
              <span className="text-sm text-soft">{done} of 4 done</span>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="space-y-2.5">{coreCards(c).map((card) => <Card key={card.key} card={card} openCount={() => setCount(card)} />)}</div>
      </section>

      <section className="px-5 pt-7" aria-label="Your own goals">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[17px] font-semibold">Just for you</h2>
          {personal.length > 0 && <button type="button" onClick={() => setEdit({ open: true, goal: null })} className="press -mr-1 flex h-9 items-center gap-1 rounded-full bg-cream px-3.5 text-sm font-semibold"><Plus size={16} />Add</button>}
        </div>
        <div className="space-y-2.5">
          {personal.map((card) => <Card key={card.key} card={card} openCount={() => setCount(card)} onEdit={() => setEdit({ open: true, goal: card.goal! })} />)}
          {!personal.length && (
            <button type="button" onClick={() => setEdit({ open: true, goal: null })} className="press flex w-full items-center gap-4 rounded-[22px] border-[1.5px] border-dashed border-ink/20 p-4 text-left">
              <span className="grid size-13 place-items-center rounded-2xl bg-cream"><Plus size={22} /></span>
              <span><span className="block font-semibold">Add a goal of your own</span><span className="text-sm text-soft">Private unless you decide to share it</span></span>
            </button>
          )}
        </div>
      </section>

      {showInstall && (
        <div className="mx-5 mt-7 flex items-center gap-3 rounded-[22px] bg-cream p-4">
          <Smartphone size={22} className="shrink-0" />
          <button type="button" onClick={() => setInstall(true)} className="flex-1 text-left"><span className="block font-semibold">Put {APP_NAME} on your home screen</span><span className="text-sm text-soft">So it opens like an app, with reminders</span></button>
          <button type="button" aria-label="Hide" onClick={() => { localStorage.setItem("baddies-install-hidden", "1"); setShowInstall(false); }} className="press grid size-9 place-items-center"><X size={18} /></button>
        </div>
      )}

      {party > 0 && <Petals />}
      <MemberSheet member={member} onClose={() => setMember(null)} />
      <CountSheet card={count} onClose={() => setCount(null)} />
      <GoalSheet open={edit.open} goal={edit.goal} onClose={() => setEdit((e) => ({ ...e, open: false }))} />
      <InstallSheet open={install} onClose={() => setInstall(false)} />
    </div>
  );
}

/** A goal. It's quiet until it's done, then floods with its own colour. */
function Card({ card, openCount, onEdit }: { card: GoalCard; openCount: () => void; onEdit?: () => void }) {
  const { me, day, entries, setValue } = useApp();
  const e = entryOf(entries, me!.id, day, card.key);
  const value = e?.value ?? 0, done = e?.done ?? false;
  const counts = card.target !== 1 || card.unit !== "";
  const color = card.core ? FILL[card.core] : PERSONAL_FILL;
  const toggle = () => { navigator.vibrate?.(12); setValue(card, done ? 0 : card.target); };
  const hint = counts ? (done ? `${value} ${card.unit}, done`.replace(" ,", ",") : `${value} of ${card.target} ${card.unit}`) : done ? "Done" : card.hint;
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-cream">
      <span aria-hidden className="absolute inset-0 transition-[clip-path] duration-500 ease-[var(--ease)]" style={{ background: color, clipPath: `circle(${done ? "150%" : "0%"} at calc(100% - 40px) 50%)` }} />
      <div className={cx("relative flex items-center gap-3.5 p-3.5 transition-colors duration-300", done && "text-white")}>
        <button type="button" onClick={counts ? openCount : toggle} aria-pressed={counts ? undefined : done} className="flex min-w-0 flex-1 items-center gap-3.5 text-left">
          <span className={cx("grid size-[60px] shrink-0 place-items-center rounded-[17px] text-3xl", done ? "bg-white/90" : "bg-white")}>
            {card.core ? <GoalArt kind={card.core} level={value / card.target} /> : card.emoji}
          </span>
          <span className="min-w-0">
            <span className="line-clamp-2 block text-[16px] font-semibold leading-snug">{card.title}</span>
            <span className={cx("mt-0.5 block text-sm tabular-nums", done ? "text-white/80" : "text-soft")}>{hint}</span>
          </span>
        </button>
        {onEdit && <button type="button" onClick={onEdit} aria-label={`Edit ${card.title}`} className="press grid size-9 place-items-center opacity-60"><Pencil size={16} /></button>}
        {counts && !done ? (
          <button type="button" onClick={() => { navigator.vibrate?.(8); setValue(card, value + card.step); }} className="press flex h-11 shrink-0 items-center gap-1 rounded-full bg-ink pl-3 pr-4 text-sm font-semibold text-white"><Plus size={16} />{card.step} {card.unit}</button>
        ) : (
          <button type="button" onClick={counts ? openCount : toggle} aria-label={done ? `${card.title}: done. Tap to change` : `Mark done: ${card.title}`} className="press grid size-11 shrink-0 place-items-center">
            <span className={cx("grid size-8 place-items-center rounded-full", done ? "bg-white" : "border-2 border-ink/25")}>
              {done && <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", bounce: 0.5, duration: 0.5 }} style={{ color }}><Check size={19} strokeWidth={3.2} /></motion.span>}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
