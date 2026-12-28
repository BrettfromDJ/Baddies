"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight, Pencil, Plus, Smartphone, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatDay, weekOf } from "@/lib/dates";
import { isInstalled, shareInvite } from "@/lib/device";
import { coreCards, coreDone, entryOf, personalCard, type GoalCard } from "@/lib/goals";
import { dayNumber, firstDayFor, isOver, lastDay } from "@/lib/stats";
import { useSkin } from "@/lib/skin";
import { useApp } from "@/lib/store";
import type { Goal, Member } from "@/lib/types";
import { GOAL_COLOR, Mark, Petals, Photo } from "./art";
import { PhotoRow } from "./moments";
import { CountSheet, GoalSheet, InstallSheet, MemberSheet, plural } from "./sheets";
import { Avatar, cx, RingAvatar } from "./ui";

/** Everything the Today screen knows about the day on show. Each layout draws it its own way. */
export function useToday() {
  const { me, circle, members, goals, entries, today, day } = useApp();
  const mine = me!.id, c = circle!;
  const self = members.find((m) => m.id === mine);
  const done = coreDone(entries, mine, day);
  const n = dayNumber(c, day);
  const over = isOver(c, today);

  // Petals only when a tap finishes the day, not when opening a day that’s already closed.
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
  const closedText = day !== today || members.length < 2 ? "All four goals, done." : closedToday.length === members.length - 1 ? "Everyone finished today, and something rare bloomed." : closedToday.length ? `${closedToday.map((m) => m.name).join(" and ")} finished too. Cheer the rest on.` : "You’re first today. Cheer the others on.";
  return { mine, c, done, n, over, party, personal, closedToday, firstDay, closedText };
}

export function Today({ openSettings, openRecap }: { openSettings: () => void; openRecap: () => void }) {
  const { me, members, entries, today, day, setDay, setTab } = useApp();
  const skin = useSkin((s) => s.skin);
  const [member, setMember] = useState<Member | null>(null);
  const [count, setCount] = useState<GoalCard | null>(null);
  const [edit, setEdit] = useState<{ open: boolean; goal: Goal | null }>({ open: false, goal: null });
  const [install, setInstall] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  useEffect(() => { setShowInstall(!isInstalled() && !localStorage.getItem("baddies-install-hidden")); }, []);

  const { mine, c, done, n, over, party, personal, closedToday, firstDay, closedText } = useToday();

  return (
    <div className="scroll-area h-full pb-8">
      <div className="page-top px-4 pt-2">
        <Photo top of="matcha" dim={0.62} at="50% 58%" className="min-h-[236px] rounded-[24px] p-5 pb-[108px] text-on-photo">
          <header className="relative flex items-start justify-between gap-3">
            <h1 className="display hero min-w-0 pt-0.5 text-on-photo-title">
              {n < 1 ? `Starts ${formatDay(c.start_date, { weekday: "long" })}` : over && day === today ? "You made it" : `Day ${n}${c.length_days ? ` of ${c.length_days}` : ""}`}
            </h1>
            <button type="button" onClick={openSettings} aria-label="Your profile and settings" data-round className="press shrink-0 rounded-full ring-2 ring-white"><Avatar id={me!.id} name={me!.name} color={me!.color} size={44} /></button>
          </header>
        </Photo>
      </div>

      <div className="page-card relative mx-6 -mt-[88px] rounded-[24px] bg-white px-3 pb-3.5 pt-3 shadow-[0_1px_2px_rgb(40_30_25/0.06),0_4px_16px_rgb(40_30_25/0.06)]">
        <p className="mb-2 flex min-h-6 items-center justify-between px-1 text-sm"><span className="font-semibold">{formatDay(day, { weekday: "long", month: "long", day: "numeric" })}</span>{day !== today && <button type="button" className="-my-2 py-2 font-semibold underline decoration-ink/30 underline-offset-4" onClick={() => setDay(today)}>Back to today</button>}</p>
        <div className="grid grid-cols-7 gap-1" role="group" aria-label="This week">
          {weekOf(day).map((d) => {
            const k = coreDone(entries, mine, d);
            const off = d > today || d < firstDay;
            return (
              <button key={d} type="button" disabled={off} onClick={() => setDay(d)} aria-pressed={d === day}
                aria-label={`${formatDay(d, { weekday: "long", month: "long", day: "numeric" })}${off ? "" : `, ${k} of 4 done`}`} className="press flex flex-col items-center gap-1 disabled:!opacity-100">
                <span className={cx("text-xs", d === today ? "font-semibold text-ink" : "text-soft")}>{formatDay(d, { weekday: "narrow" })}</span>
                <span className={cx("relative grid aspect-square w-full max-w-11 place-items-center overflow-hidden rounded-full", !off && "bg-cream", d === day && "ring-[1.5px] ring-ink ring-offset-2")}>
                  {!off && <span className="absolute inset-x-0 bottom-0 bg-pink transition-[height] duration-500" style={{ height: `${k * 25}%` }} />}
                  <span className={cx("relative text-[15px] tabular-nums", off ? "text-soft/60" : "font-medium text-ink")}>{Number(d.slice(8))}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="no-bar mt-6 flex gap-3 overflow-x-auto px-4 pb-1">
        {members.map((m) => (
          <button key={m.id} type="button" onClick={() => (m.id === mine ? openSettings() : setMember(m))} className="press flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <RingAvatar id={m.id} name={m.name} color={m.color} done={coreDone(entries, m.id, today)} size={68} />
            <span className="w-full truncate text-center text-[13px] font-medium">{m.id === mine ? "You" : m.name}</span>
            <span className="sr-only">{coreDone(entries, m.id, today)} of 4 done today</span>
          </button>
        ))}
        <button type="button" onClick={() => void shareInvite()} className="press flex w-[68px] shrink-0 flex-col items-center gap-1.5">
          <span className="grid size-[68px] place-items-center rounded-full border-[1.5px] border-dashed border-ink/30"><Plus size={22} /></span>
          <span className="text-[13px] text-soft">Invite</span>
        </button>
      </div>

      {skin !== "original" && <Ticker />}

      {over && day === today && (
        <button type="button" onClick={openRecap} className="press mx-4 mt-6 flex w-[calc(100%-32px)] items-center gap-4 rounded-[24px] bg-pink p-5 text-left">
          <Mark size={52} />
          <span className="flex-1"><span className="display title block">{plural(c.length_days ?? 0, "day")} done</span><span className="mt-1 block text-sm">Finished {formatDay(lastDay(c)!, { month: "long", day: "numeric" })}. Look back, or start a new round from the Circle tab.</span></span>
        </button>
      )}

      <PhotoRow />

      <section className="px-4 pt-8" aria-label="Shared goals">
        <AnimatePresence mode="popLayout" initial={false}>
          {done === 4 ? (
            <motion.button key="closed" type="button" onClick={() => setTab("circle")} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", bounce: 0, duration: 0.5 }} className="day-closed mb-3 flex w-full items-center gap-3.5 rounded-[24px] bg-pink p-4 text-left">
              <Mark size={44} />
              <span className="min-w-0 flex-1">
                <span role="heading" aria-level={2} className="display title block">{n >= 1 ? `Day ${n} is closed` : "All done"}</span>
                <span className="mt-0.5 block text-sm">{closedText}</span>
              </span>
              <ChevronRight size={20} className="shrink-0" />
            </motion.button>
          ) : (
            <motion.div key="open" exit={{ opacity: 0 }} className="mb-3">
              <h2 className="display title">{done === 0 ? "Four to close the day" : `${4 - done} left to close the day`}</h2>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="grid grid-cols-2 gap-3">{coreCards(c).map((card) => <Tile key={card.key} card={card} openCount={() => setCount(card)} />)}</div>
      </section>

      <section className="px-4 pt-8" aria-label="Your own goals">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="display title">Just for you</h2>
          {personal.length > 0 && <button type="button" onClick={() => setEdit({ open: true, goal: null })} className="press -mr-2 flex h-11 items-center gap-1 px-2 font-semibold"><Plus size={17} />Add</button>}
        </div>
        {personal.length ? (
          <div className="divide-y divide-line rounded-[24px] bg-white px-2 shadow-[inset_0_0_0_1px_var(--line)]">
            {personal.map((card) => <Note key={card.key} card={card} openCount={() => setCount(card)} onEdit={() => setEdit({ open: true, goal: card.goal! })} />)}
          </div>
        ) : (
          <button type="button" onClick={() => setEdit({ open: true, goal: null })} className="press flex w-full items-center gap-4 rounded-[24px] bg-white p-4 text-left shadow-[inset_0_0_0_1px_var(--line)]">
            <span className="grid size-11 place-items-center rounded-full bg-cream"><Plus size={22} /></span>
            <span><span className="block font-semibold">Add a goal of your own</span><span className="text-sm text-soft">Private unless you decide to share it</span></span>
          </button>
        )}
      </section>

      {showInstall && (
        <div className="mx-4 mt-8 flex items-center gap-3 rounded-[24px] bg-white py-3 pl-4 pr-1.5 shadow-[inset_0_0_0_1px_var(--line)]">
          <Smartphone size={22} className="shrink-0" />
          <button type="button" onClick={() => setInstall(true)} className="min-h-11 flex-1 text-left"><span className="block font-semibold">Add to your home screen</span><span className="text-sm text-soft">Opens like an app, with reminders</span></button>
          <button type="button" aria-label="Hide" onClick={() => { localStorage.setItem("baddies-install-hidden", "1"); setShowInstall(false); }} className="press grid size-11 shrink-0 place-items-center"><X size={18} /></button>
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

/** How everyone is doing today, running past on a strip. The same news is in the list on the Circle tab. */
function Ticker() {
  const { members, entries, today, me } = useApp();
  const news = members.filter((m) => m.id !== me!.id).map((m) => { const k = coreDone(entries, m.id, today); return k === 4 ? `${m.name} closed the day` : k ? `${m.name} has ${4 - k} to go` : `${m.name} is up next`; });
  if (!news.length) return null;
  // Repeated until it fills the strip, then doubled so the loop has no seam.
  const line = Array.from({ length: Math.ceil(6 / news.length) }, () => news).flat();
  return (
    <div className="ticker mt-5" aria-hidden style={{ ["--run" as string]: `${line.length * 5}s` }}>
      <div>{[...line, ...line].map((t, i) => <span key={i}><svg width="13" height="13" viewBox="0 0 26 26" fill="currentColor">{[0, 72, 144, 216, 288].map((r) => <circle key={r} cx="13" cy="6.500" r="5.800" transform={`rotate(${r} 13 13)`} />)}<circle cx="13" cy="13" r="3.200" fill="var(--ticker)" /></svg>{t}</span>)}</div>
    </div>
  );
}

export function useCard(card: GoalCard) {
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

export const pop = { initial: { scale: 0.4, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { type: "spring", bounce: 0.3, duration: 0.4 } } as const;

/** A shared goal. The words sit under the photo, so the photo stays bright, and the action always sits in the same corner. */
function Tile({ card, openCount }: { card: GoalCard; openCount: () => void }) {
  const { value, done, counts, hint, toggle, add } = useCard(card);
  const main = counts ? openCount : toggle, color = GOAL_COLOR[card.core!];
  return (
    <div data-done={done || undefined} style={{ ["--goal" as string]: color }} className="goal-tile flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[inset_0_0_0_1px_var(--line)]">
      <Photo of={card.core!} dim={0} className="aspect-[4/3]">
        <button type="button" tabIndex={-1} aria-hidden onClick={main} className="absolute inset-0" />
        {counts && <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-white/70"><span className="block h-full transition-[width] duration-500" style={{ width: `${Math.min(100, (value / card.target) * 100)}%`, background: color }} /></span>}
      </Photo>
      <div className="flex flex-1 items-center gap-1 pl-3.5 pr-2">
        <button type="button" onClick={main} aria-pressed={counts ? undefined : done} className="flex min-w-0 flex-1 flex-col justify-center self-stretch py-3 text-left">
          <span className="line-clamp-3 break-words font-semibold leading-snug">{card.title}</span>
          <span className="mt-0.5 text-sm tabular-nums text-soft">{hint || "Not yet"}</span>
        </button>
        {counts && !done ? (
          <button type="button" onClick={add} aria-label={`Add ${card.step} ${card.unit}`} className="press grid size-11 shrink-0 place-items-center rounded-full bg-cream text-sm font-semibold">+{card.step}</button>
        ) : (
          <button type="button" onClick={main} aria-label={done ? `${card.title}: done. Tap to change` : `Mark done: ${card.title}`} className="press grid size-11 shrink-0 place-items-center">
            {done ? <motion.span {...pop} className="goal-check grid size-9 place-items-center rounded-full" style={{ background: color }}><Check size={18} strokeWidth={2.8} /></motion.span>
              : <span className="size-9 rounded-full border-[1.5px] border-ink/30" />}
          </button>
        )}
      </div>
    </div>
  );
}

/** A personal goal, as a line on a sticky note. */
function Note({ card, openCount, onEdit }: { card: GoalCard; openCount: () => void; onEdit: () => void }) {
  const { done, counts, hint, toggle, add } = useCard(card);
  const main = counts ? openCount : toggle;
  return (
    <div className="flex items-center gap-1 py-1.5">
      <button type="button" onClick={main} aria-label={done ? `${card.title}: done. Tap to change` : `Mark done: ${card.title}`} className="press grid size-11 shrink-0 place-items-center">
        <span className={cx("grid size-7 place-items-center rounded-full", done ? "bg-pink text-ink" : "border-[1.5px] border-ink/35")}>{done && <motion.span {...pop}><Check size={16} strokeWidth={3.4} /></motion.span>}</span>
      </button>
      <button type="button" onClick={main} aria-pressed={counts ? undefined : done} className="min-w-0 flex-1 py-1.5 text-left">
        <span className={cx("line-clamp-2 block text-[16px] font-semibold leading-snug", done && "text-soft")}><span aria-hidden>{card.emoji}</span> {card.title}</span>
        <span className="block text-sm tabular-nums text-soft">{hint}</span>
      </button>
      {counts && !done && <button type="button" onClick={add} className="press flex h-11 shrink-0 items-center gap-1 rounded-full bg-cream pl-3 pr-3.5 text-sm font-semibold"><Plus size={15} />{card.step} {card.unit}</button>}
      <button type="button" onClick={onEdit} aria-label={`Edit ${card.title}`} className="press grid size-11 shrink-0 place-items-center text-soft"><Pencil size={15} /></button>
    </div>
  );
}
