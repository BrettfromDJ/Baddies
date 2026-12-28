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
import { GOAL_COLOR, Mark, Petals, Photo, Star, Stars } from "./art";
import { CountSheet, GoalSheet, InstallSheet, MemberSheet, plural } from "./sheets";
import { Avatar, cx, RingAvatar } from "./ui";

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
      <div className="px-3 pt-2">
        <Photo of="matcha" dim={0.36} at="50% 38%" className="h-[clamp(270px,40dvh,340px)] rounded-[28px] p-5 text-white">
          <Stars at={[[72, 36, 26, "var(--butter-2)", -12], [84, 47, 15, "#fff", 14], [9, 58, 18, "var(--pink)", 10], [22, 67, 11, "#fff", -8]]} />
          <header className="relative flex items-start justify-between gap-3">
            <h1 className="on-photo min-w-0">
              {n < 1 ? <span className="display block text-[clamp(44px,13.5vw,58px)] text-butter">Starts {formatDay(c.start_date, { weekday: "long" })}</span>
                : over && day === today ? <span className="display block text-[clamp(50px,16vw,68px)] text-butter">You made it</span>
                : <><span className="display block text-[clamp(68px,22vw,92px)] text-butter tabular-nums">Day {n}</span>{c.length_days && <span className="script mt-1.5 block pl-1 text-[44px]"> of {c.length_days} days</span>}</>}
            </h1>
            <button type="button" onClick={openSettings} aria-label="Your profile and settings" className="press shrink-0 rounded-full ring-[3px] ring-white"><Avatar name={me!.name} color={me!.color} size={44} /></button>
          </header>
        </Photo>
      </div>

      <div className="relative mx-5 -mt-[92px] rounded-[22px] bg-white px-3 pb-3 pt-2.5 shadow-[0_8px_30px_rgb(70_50_40/0.14)]">
        <p className="mb-1.5 flex min-h-6 items-center justify-between px-1 text-sm"><span className="font-bold">{formatDay(day, { weekday: "long", month: "long", day: "numeric" })}</span>{day !== today && <button type="button" className="-my-2 py-2 font-bold text-blue" onClick={() => setDay(today)}>Back to today</button>}</p>
        <div className="grid grid-cols-7 gap-1" role="group" aria-label="This week">
          {weekOf(day).map((d) => {
            const k = coreDone(entries, mine, d);
            const off = d > today || d < firstDay;
            return (
              <button key={d} type="button" disabled={off} onClick={() => setDay(d)} aria-pressed={d === day}
                aria-label={`${formatDay(d, { weekday: "long", month: "long", day: "numeric" })}${off ? "" : `, ${k} of 4 done`}`} className="press flex flex-col items-center gap-1 disabled:!opacity-100">
                <span className={cx("text-xs", d === today ? "font-bold text-ink" : "text-soft")}>{formatDay(d, { weekday: "narrow" })}</span>
                <span className={cx("relative grid aspect-square w-full max-w-11 place-items-center overflow-hidden rounded-full", !off && "bg-cream", d === day && "ring-2 ring-ink ring-offset-2")}>
                  {!off && <span className="absolute inset-x-0 bottom-0 bg-pink transition-[height] duration-500" style={{ height: `${k * 25}%` }} />}
                  <span className={cx("relative text-[15px] tabular-nums", off ? "text-soft/60" : "font-bold text-ink")}>{Number(d.slice(8))}</span>
                </span>
              </button>
            );
          })}
        </div>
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
        <button type="button" onClick={openRecap} className="press mx-5 mt-5 flex w-[calc(100%-40px)] items-center gap-4 rounded-[24px] bg-pink p-5 text-left">
          <Mark size={52} />
          <span className="flex-1"><span className="display block text-[26px]">{plural(c.length_days ?? 0, "day")}, together</span><span className="mt-1.5 block text-sm">Finished {formatDay(lastDay(c)!, { month: "long", day: "numeric" })}. Look back, or start a new round from the Circle tab.</span></span>
        </button>
      )}

      <section className="px-4 pt-6" aria-label="Shared goals">
        <AnimatePresence mode="popLayout" initial={false}>
          {done === 4 ? (
            <motion.div key="closed" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", bounce: 0.25, duration: 0.6 }} className="mb-3.5 flex items-center gap-4 rounded-[24px] bg-pink p-5">
              <Mark size={54} />
              <div className="flex-1">
                <h2 className="display text-[28px]">{n >= 1 ? `Day ${n} is closed` : "All done"}</h2>
                <p className="mt-1.5 text-sm">{day !== today ? "All four goals, done." : closedToday.length ? `${closedToday.map((m) => m.name).join(" and ")} finished too.` : "You're the first one today."}</p>
              </div>
              {members.length > 1 && <button type="button" onClick={() => setTab("circle")} aria-label="Cheer on your circle" className="press grid size-11 place-items-center rounded-full bg-white"><ChevronRight size={20} /></button>}
            </motion.div>
          ) : (
            <motion.div key="open" exit={{ opacity: 0 }} className="mb-3.5 flex items-end justify-between gap-3 px-1">
              <h2 className="display text-[30px]">{done === 0 ? "Four to close the day" : `${4 - done} left to close the day`}</h2>
              <span className="shrink-0 text-sm text-soft">{done} of 4 done</span>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="grid grid-cols-2 gap-3">{coreCards(c).map((card, i) => <Tile key={card.key} card={card} tilt={[-1.6, 1.4, 1.2, -1.5][i]} openCount={() => setCount(card)} />)}</div>
      </section>

      <section className="px-4 pt-8" aria-label="Your own goals">
        <div className="mb-3.5 flex items-center justify-between px-1">
          <h2 className="display text-[30px]">Just for you</h2>
          {personal.length > 0 && <button type="button" onClick={() => setEdit({ open: true, goal: null })} className="press flex h-10 items-center gap-1 rounded-full bg-ink px-4 text-sm font-bold text-butter"><Plus size={16} />Add</button>}
        </div>
        {personal.length ? (
          <div className="divide-y divide-ink/8 rounded-[22px] bg-butter px-2 py-1.5">
            {personal.map((card) => <Note key={card.key} card={card} openCount={() => setCount(card)} onEdit={() => setEdit({ open: true, goal: card.goal! })} />)}
          </div>
        ) : (
          <button type="button" onClick={() => setEdit({ open: true, goal: null })} className="press flex w-full items-center gap-4 rounded-[22px] bg-butter p-4 text-left">
            <span className="grid size-12 place-items-center rounded-full bg-white"><Plus size={22} /></span>
            <span><span className="block font-bold">Add a goal of your own</span><span className="text-sm text-soft">Private unless you decide to share it</span></span>
          </button>
        )}
      </section>

      {showInstall && (
        <div className="mx-4 mt-7 flex items-center gap-3 rounded-[22px] bg-white p-4 shadow-[inset_0_0_0_1px_var(--line)]">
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

function useCard(card: GoalCard) {
  const { me, day, entries, setValue } = useApp();
  const e = entryOf(entries, me!.id, day, card.key);
  const value = e?.value ?? 0, done = e?.done ?? false;
  const counts = card.target !== 1 || card.unit !== "";
  return {
    value, done, counts,
    hint: counts ? (done ? `${value} ${card.unit}, done`.replace(" ,", ",") : `${value} of ${card.target} ${card.unit}`) : done ? "Done" : card.hint,
    toggle: () => { navigator.vibrate?.(12); setValue(card, done ? 0 : card.target); },
    add: () => { navigator.vibrate?.(8); setValue(card, value + card.step); },
  };
}

const pop = { initial: { scale: 0, rotate: -40 }, animate: { scale: 1, rotate: 0 }, transition: { type: "spring", bounce: 0.5, duration: 0.5 } } as const;

/** A shared goal, as a photo. Finishing it turns the photo into a little print with a sticker on it. */
function Tile({ card, tilt, openCount }: { card: GoalCard; tilt: number; openCount: () => void }) {
  const { value, done, counts, hint, toggle, add } = useCard(card);
  const main = counts ? openCount : toggle;
  return (
    <motion.div initial={false} animate={{ rotate: done ? tilt : 0, padding: done ? 7 : 0 }} transition={{ type: "spring", bounce: 0.35, duration: 0.55 }}
      className={cx("aspect-[4/5] rounded-[22px] bg-white transition-shadow duration-300", done && "shadow-[0_6px_22px_rgb(70_50_40/0.18)]")}>
      <Photo of={card.core!} dim={done ? 0.38 : 0.46} className="h-full rounded-[inherit] text-white">
        <button type="button" onClick={main} aria-pressed={counts ? undefined : done} className="on-photo absolute inset-0 flex flex-col p-3.5 text-left">
          <span className={cx("display line-clamp-4 break-words text-[clamp(20px,6.3vw,27px)] transition-colors", done && "text-butter")}>{card.title}</span>
          <span className="mt-1.5 text-[13px] font-semibold leading-snug tabular-nums">{hint}</span>
        </button>
        {counts && !done && <span aria-hidden className="absolute inset-x-3.5 bottom-[62px] h-1.5 overflow-hidden rounded-full bg-white/40"><span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, (value / card.target) * 100)}%`, background: GOAL_COLOR[card.core!] }} /></span>}
        {counts && !done ? (
          <button type="button" onClick={add} className="press absolute bottom-2.5 left-2.5 flex h-11 items-center gap-1 rounded-full bg-white pl-3 pr-4 text-sm font-bold text-ink"><Plus size={16} />{card.step} {card.unit}</button>
        ) : (
          <button type="button" onClick={main} aria-label={done ? `${card.title}: done. Tap to change` : `Mark done: ${card.title}`} className="press absolute bottom-2 right-2 grid size-12 place-items-center">
            {done ? <motion.span {...pop} className="grid size-11 place-items-center rounded-full text-ink ring-[3px] ring-white" style={{ background: GOAL_COLOR[card.core!] }}><Check size={22} strokeWidth={3.2} /></motion.span>
              : <span className="size-9 rounded-full border-[2.5px] border-white bg-ink/25" />}
          </button>
        )}
        {done && <span aria-hidden className="pointer-events-none absolute bottom-4 left-4 flex items-end gap-1"><Star size={20} color={GOAL_COLOR[card.core!]} tilt={-10} /><Star size={12} tilt={12} /></span>}
      </Photo>
    </motion.div>
  );
}

/** A personal goal, as a line on a sticky note. */
function Note({ card, openCount, onEdit }: { card: GoalCard; openCount: () => void; onEdit: () => void }) {
  const { done, counts, hint, toggle, add } = useCard(card);
  const main = counts ? openCount : toggle;
  return (
    <div className="flex items-center gap-1 py-1.5">
      <button type="button" onClick={main} aria-label={done ? `${card.title}: done. Tap to change` : `Mark done: ${card.title}`} className="press grid size-11 shrink-0 place-items-center">
        <span className={cx("grid size-7 place-items-center rounded-full", done ? "bg-ink text-butter" : "border-2 border-ink/45")}>{done && <motion.span {...pop}><Check size={16} strokeWidth={3.4} /></motion.span>}</span>
      </button>
      <button type="button" onClick={main} aria-pressed={counts ? undefined : done} className="min-w-0 flex-1 py-1.5 text-left">
        <span className={cx("line-clamp-2 block text-[16px] font-bold leading-snug", done && "opacity-55")}>{card.title} <span aria-hidden>{card.emoji}</span></span>
        <span className="block text-sm tabular-nums text-soft">{hint}</span>
      </button>
      {counts && !done && <button type="button" onClick={add} className="press flex h-10 shrink-0 items-center gap-1 rounded-full bg-white pl-2.5 pr-3.5 text-sm font-bold"><Plus size={15} />{card.step} {card.unit}</button>}
      <button type="button" onClick={onEdit} aria-label={`Edit ${card.title}`} className="press grid size-11 shrink-0 place-items-center text-soft"><Pencil size={15} /></button>
    </div>
  );
}
