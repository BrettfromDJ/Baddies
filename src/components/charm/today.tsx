"use client";

import { Check, Pencil, Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatDay, toDay, weekOf } from "@/lib/dates";
import { isInstalled, shareInvite } from "@/lib/device";
import { CORE, coreCards, coreDone, entryOf, type GoalCard } from "@/lib/goals";
import { awardOf } from "@/lib/awards";
import { lastDay } from "@/lib/stats";
import { useApp } from "@/lib/store";
import type { CoreGoal, Goal, Member } from "@/lib/types";
import { openGarden } from "../garden";
import { PhotoRow, takePhoto, useMyPhoto, usePhotosOn } from "../moments";
import { CountSheet, GoalSheet, InstallSheet, MemberSheet, plural } from "../sheets";
import { pop, useCard, useToday } from "../today";
import { Avatar, cx, RingAvatar } from "../ui";
import { burst } from "./fx";
import { Big, Charm, DayFlower, Drape, GOAL_CHARM, GoalCharm, Strip } from "./kit";
import { DayClosed } from "./moments";
import { Hang, Liquid, Spin, type SpinHandle, type Spins } from "./toy";

/** For each goal’s charm, in percent of the width: where it hangs, how long its cord is, and how far the picture tucks up over the end of it. */
const HANG = [[13, 7, 2.300], [37.5, 9, 1.900], [62.500, 9, 6.500], [87, 7, 3.800]];

export function CharmToday({ openSettings, openRecap }: { openSettings: () => void; openRecap: () => void }) {
  const { me, members, entries, today, day, setDay, setTab, setValue, moments, earned } = useApp();
  const { mine, c, done, n, over, party, personal, firstDay, closedText } = useToday();
  const [member, setMember] = useState<Member | null>(null);
  const [count, setCount] = useState<GoalCard | null>(null);
  const [edit, setEdit] = useState<{ open: boolean; goal: Goal | null }>({ open: false, goal: null });
  const [install, setInstall] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  useEffect(() => { setShowInstall(!isInstalled() && !localStorage.getItem("baddies-install-hidden")); }, []);

  // The hanging charms are a shortcut to the cards further down.
  const tap = (g: CoreGoal) => {
    const card = coreCards(c).find((x) => x.core === g)!;
    if (card.unit) return setCount(card);
    navigator.vibrate?.(12);
    const was = entryOf(entries, mine, day, g)?.done;
    setValue(card, was ? 0 : card.target);
    const el = document.getElementById(`hang-${g}`);
    if (!was && el) burst(el, { count: 10 });
  };
  const [closing, setClosing] = useState(false);
  // Give the last charm a moment to land before the finale.
  useEffect(() => {
    if (!party) return;
    const t = setTimeout(() => { setCount(null); setClosing(true); }, 900);
    return () => clearTimeout(t);
  }, [party]);
  const photosOn = usePhotosOn(), myPhoto = useMyPhoto();
  const addPhoto = photosOn && !myPhoto && day === today;
  const allDone = day === today && members.length > 1 && members.every((m) => coreDone(entries, m.id, today) === 4);
  const finished = over && day === today;
  const title = n < 1 ? `Starts ${formatDay(c.start_date, { weekday: "long" })}` : finished ? "You made it" : `Day ${n}${c.length_days ? ` of ${c.length_days}` : ""}`;
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name;
  const extra = [
    ...(moments ?? []).filter((m) => m.day === today && m.user_id !== mine && nameOf(m.user_id)).map((m) => `${nameOf(m.user_id)} shared a photo`),
    ...(earned ?? []).filter((e) => e.user_id !== mine && toDay(new Date(e.earned_at)) === today && nameOf(e.user_id) && awardOf(e.kind)).slice(0, 3).map((e) => `${nameOf(e.user_id)} earned ${awardOf(e.kind)!.title}`),
  ];
  const news = members.filter((m) => m.id !== mine).map((m) => { const k = coreDone(entries, m.id, today); return k === 4 ? `${m.name} closed the day` : k ? `${m.name} has ${4 - k} to go` : `${m.name} is up next`; }).concat(extra);

  return (
    <div className="scroll-area h-full pb-10">
      <header data-top className="glow relative overflow-hidden pb-3 [container-type:inline-size]">
        <div className="flex items-center justify-between px-4 pt-2">
          <Charm of="aster" className="size-10" />
          <button type="button" onClick={openSettings} aria-label="Your profile and settings" data-round className="press grid size-12 place-items-center"><Avatar id={me!.id} name={me!.name} color={me!.color} size={48} /></button>
        </div>
        <Drape word={me!.name.split(" ")[0]}>
          {(y) => CORE.map((g, i) => {
            const [x, cord, tuck] = HANG[i];
            return (
              <div key={g} aria-hidden className="hang absolute" style={{ left: `${x}cqw`, top: `${y(x)}cqw`, ["--turn" as string]: `${i % 2 ? 2.500 : -2.500}deg`, animationDelay: `${i * -0.9}s` }}>
                <Hang weight={1 + (i % 2) * 0.35} onTap={() => tap(g)}>
                <i className="mx-auto block w-[2px] bg-white" style={{ height: `${cord}cqw` }} />
                <span id={`hang-${g}`} className="block" style={{ marginTop: `-${tuck}cqw` }}><GoalCharm goal={g} done={!!entryOf(entries, mine, day, g)?.done} className="w-[23cqw]" /></span>
                </Hang>
              </div>
            );
          })}
        </Drape>
        <h1 aria-label={title} className="relative pointer-events-none mt-[17.5cqw] px-3 [&_.hop]:pointer-events-auto"><Big text={n < 1 ? "SOON" : finished ? "DONE" : `DAY ${n}`} /></h1>
      </header>
      <Strip news={news.length ? news : ["Four goals a day", "Your circle starts here"]} />

      <section className="px-4 pt-6" aria-label="This week">
        <div className="flex items-end justify-between gap-3">
          <div><h2 className="display title">{formatDay(day, { weekday: "long", month: "long", day: "numeric" })}</h2><p className="caps mt-1">{title}</p></div>
          {day !== today && <button type="button" className="pill press" data-kind="outline" onClick={() => setDay(today)}>Back to today</button>}
        </div>
        <div className="-mx-1 mt-4 grid grid-cols-7" role="group" aria-label="This week">
          {weekOf(day).map((d, i) => {
            const k = coreDone(entries, mine, d), off = d > today || d < firstDay;
            return (
              <button key={d} type="button" disabled={off} onClick={() => setDay(d)} aria-pressed={d === day}
                aria-label={`${formatDay(d, { weekday: "long", month: "long", day: "numeric" })}${off ? "" : `, ${k} of 4 done`}`} className="press flex flex-col items-center gap-1 disabled:!opacity-100">
                <span className={cx("grid h-6 w-8 place-items-center rounded-full text-xs font-semibold", d === day ? "bg-[var(--neon)] text-ink" : "text-soft")}>{formatDay(d, { weekday: "narrow" })}</span>
                <DayFlower day={d} done={k} off={off} i={i * 2} />
              </button>
            );
          })}
        </div>
      </section>

      {finished && (
        <Feature charm="star" title={`${plural(c.length_days ?? 0, "day")} done`} text={`Finished ${formatDay(lastDay(c)!, { month: "long", day: "numeric" })}. Look back, or start a new round from the Circle tab.`} action="Look back" onClick={openRecap} />
      )}

      <PhotoRow />

      <section className="px-4 pt-9" aria-label="Shared goals">
        <h2 className="display title">{done === 4 ? (n >= 1 ? `Day ${n} is closed` : "All done") : done === 0 ? "Four to close the day" : `${4 - done} left to close the day`}</h2>
        {done === 4 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", bounce: 0, duration: 0.5 }} className="mt-1 flex items-center justify-between gap-3">
            <p className="text-soft">{closedText}</p>
            {members.length > 1 && <button type="button" onClick={() => setTab("circle")} className="pill press">Cheer</button>}
          </motion.div>
        )}
        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6">{coreCards(c).map((card) => <Card key={card.key} card={card} openCount={() => setCount(card)} />)}</div>
      </section>

      <section className="pt-10" aria-label="Your circle today">
        <h2 className="display title px-4">Your circle today</h2>
        <div className="no-bar mt-4 flex gap-2 overflow-x-auto px-3 pb-1">
          {members.map((m) => (
            <button key={m.id} type="button" onClick={() => (m.id === mine ? openSettings() : setMember(m))} className="press flex w-[80px] shrink-0 flex-col items-center">
              <RingAvatar id={m.id} name={m.name} color={m.color} done={coreDone(entries, m.id, today)} size={78} />
              <span className="mt-1.5 w-full truncate text-center text-[15px] font-medium">{m.id === mine ? "You" : m.name}</span>
              <span className="text-[13px] text-soft" aria-hidden>{coreDone(entries, m.id, today)} of 4</span>
              <span className="sr-only">{coreDone(entries, m.id, today)} of 4 done today</span>
            </button>
          ))}
          <button type="button" onClick={() => void shareInvite()} className="press flex w-[80px] shrink-0 flex-col items-center">
            <span className="grid size-[78px] place-items-center"><span className="pearl-flower grid size-[70px] place-items-center"><Plus size={24} /></span></span>
            <span className="mt-1.5 text-[15px] font-medium">Invite</span>
          </button>
        </div>
      </section>

      <section className="px-4 pt-10" aria-label="Your own goals">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="display title">Just for you</h2>
          {personal.length > 0 && <button type="button" onClick={() => setEdit({ open: true, goal: null })} data-kind="outline" className="pill press"><Plus size={16} />Add</button>}
        </div>
        {personal.length ? (
          <div className="divide-y divide-line">{personal.map((card) => <Line key={card.key} card={card} openCount={() => setCount(card)} onEdit={() => setEdit({ open: true, goal: card.goal! })} />)}</div>
        ) : (
          <button type="button" onClick={() => setEdit({ open: true, goal: null })} className="press mt-3 flex w-full items-center gap-4 text-left">
            <span className="pearl-flower grid size-16 shrink-0 place-items-center"><Plus size={22} /></span>
            <span><span className="block font-semibold">Add a goal of your own</span><span className="text-sm text-soft">Private unless you decide to share it</span></span>
          </button>
        )}
      </section>

      {showInstall && (
        <div className="glow relative mx-4 mt-10 flex items-center gap-3 rounded-[16px] py-3 pl-3 pr-1.5">
          <Charm of="aster" className="size-12 shrink-0" />
          <button type="button" onClick={() => setInstall(true)} className="min-h-11 flex-1 text-left"><span className="block font-semibold">Add to your home screen</span><span className="text-sm">Opens like an app, with reminders</span></button>
          <button type="button" aria-label="Hide" onClick={() => { localStorage.setItem("baddies-install-hidden", "1"); setShowInstall(false); }} className="press grid size-11 shrink-0 place-items-center"><X size={18} /></button>
        </div>
      )}

      <AnimatePresence>{closing && <DayClosed n={n} text={closedText} onClose={() => setClosing(false)} next={allDone ? { label: "See what bloomed", go: openGarden } : addPhoto ? { label: "Add today’s photo", go: takePhoto } : members.length > 1 ? { label: "Cheer the others on", go: () => setTab("circle") } : undefined} />}</AnimatePresence>
      <MemberSheet member={member} onClose={() => setMember(null)} />
      <CountSheet card={count} onClose={() => setCount(null)} />
      <GoalSheet open={edit.open} goal={edit.goal} onClose={() => setEdit((e) => ({ ...e, open: false }))} />
      <InstallSheet open={install} onClose={() => setInstall(false)} />
    </div>
  );
}

/** A wide card on the glow: words and a button on the left, a charm on the right. */
export function Feature({ charm, title, text, action, onClick }: { charm: Spins; title: string; text: string; action: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="shelf glow press mx-4 mt-9 flex w-[calc(100%-32px)] items-center gap-2 rounded-[16px] py-5 pl-5 pr-3 text-left">
      <span className="min-w-0 flex-1"><span className="display title block !text-ink">{title}</span><span className="mb-4 mt-1 block font-medium">{text}</span><span className="pill">{action}</span></span>
      <span className="hello-float block w-[38%] shrink-0"><Spin of={charm} /></span>
    </button>
  );
}

/** A shared goal, shown like something in a shop window: charm, name, one yellow button. */
function Card({ card, openCount }: { card: GoalCard; openCount: () => void }) {
  const { value, done, counts, hint, toggle, add } = useCard(card);
  const main = counts ? openCount : toggle;
  const charm = useRef<SpinHandle>(null), was = useRef(done);
  // However the goal got finished, its charm celebrates.
  useEffect(() => {
    if (done && !was.current) {
      charm.current?.spin(2);
      if (charm.current?.el?.checkVisibility()) burst(charm.current.el, { count: 14 });
    }
    was.current = done;
  }, [done]);
  return (
    <div className="shelf flex flex-col items-center text-center" data-done={done || undefined}>
      <button type="button" tabIndex={-1} aria-hidden onClick={main} className="glow press relative grid aspect-[4/4.7] w-full place-items-center overflow-hidden rounded-[16px]">
        {card.core === "water" && <Liquid level={value / card.target} />}
        <motion.span animate={done ? { scale: [1, 0.86, 1.25, 1.08], y: [0, 10, -26, 0] } : { scale: 1, y: 0 }} initial={false} transition={{ duration: 0.75, ease: "easeOut" }} className="relative block w-[80%]"><Spin of={GOAL_CHARM[card.core!] as Spins} ref={charm} className="w-full" /></motion.span>
        {done && <motion.span {...pop} className="done-flower absolute right-1.5 top-1.5 grid size-14 place-items-center"><Check size={20} strokeWidth={3.200} /></motion.span>}
        {counts && card.core !== "water" && <span className="absolute inset-x-3 bottom-3 h-2.5 overflow-hidden rounded-full bg-white/55"><span className="block h-full rounded-full bg-[var(--neon)] transition-[width] duration-500" style={{ width: `${Math.min(100, (value / card.target) * 100)}%` }} /></span>}
      </button>
      <button type="button" onClick={main} aria-pressed={counts ? undefined : done} className="mt-1 flex w-full flex-1 flex-col items-center py-2">
        <span className="serif line-clamp-3 text-balance break-words pb-0.5 text-[20px] leading-[1.12]">{card.title}</span>
        {counts && <span className="mt-0.5 text-sm tabular-nums text-soft">{hint}</span>}
      </button>
      {counts && !done ? <button type="button" onClick={(e) => { add(); burst(e.currentTarget, { emoji: card.core === "water" ? "💧" : null, count: 6, power: 0.7 }); }} aria-label={`Add ${card.step} ${card.unit}`} className="pill press">+{card.step} {card.unit}</button>
        : <button type="button" onClick={main} data-kind={done ? "outline" : undefined} aria-label={done ? `${card.title}: done. Tap to change` : `Mark done: ${card.title}`} className="pill press">{done ? "Done" : "Mark done"}</button>}
    </div>
  );
}

function Line({ card, openCount, onEdit }: { card: GoalCard; openCount: () => void; onEdit: () => void }) {
  const { done, counts, hint, toggle, add } = useCard(card);
  const main = counts ? openCount : toggle;
  const face = useRef<HTMLButtonElement>(null), was = useRef(done);
  useEffect(() => {
    if (done && !was.current && face.current?.checkVisibility()) burst(face.current, { emoji: card.emoji, count: 9 });
    was.current = done;
  }, [done, card.emoji]);
  return (
    <div className="flex items-center gap-2 py-2.5">
      <button ref={face} type="button" onClick={main} aria-label={done ? `${card.title}: done. Tap to change` : `Mark done: ${card.title}`} className="press relative -ml-1 grid size-14 shrink-0 place-items-center">
        <i className="day-flower" /><i className="day-flower full transition-opacity duration-300" style={{ opacity: done ? 1 : 0 }} /><span aria-hidden className="relative text-[22px] leading-none">{card.emoji}</span>
      </button>
      <button type="button" onClick={main} aria-pressed={counts ? undefined : done} className="min-w-0 flex-1 py-1 text-left">
        <span className="line-clamp-2 font-semibold leading-snug">{card.title}</span>
        <span className="block text-sm tabular-nums text-soft">{done && !counts ? "Done" : hint}</span>
      </button>
      {counts && !done && <button type="button" onClick={add} className="pill press">+{card.step} {card.unit}</button>}
      {done && <Check size={20} strokeWidth={2.800} className="shrink-0" aria-hidden />}
      <button type="button" onClick={onEdit} aria-label={`Edit ${card.title}`} className="press -mr-2 grid size-11 shrink-0 place-items-center text-soft"><Pencil size={16} /></button>
    </div>
  );
}
