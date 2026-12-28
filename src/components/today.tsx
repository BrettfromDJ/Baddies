"use client";

import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { addDays, formatDay, toDay } from "@/lib/dates";
import { isInstalled } from "@/lib/device";
import { CORE, coreCards, coreDone, entryOf, personalCard, type GoalCard } from "@/lib/goals";
import { dayNumber, firstDayFor, isOver } from "@/lib/stats";
import { useApp } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { Avatar, colorOf, Flower, onePetal, petalsOf, petalsToGo } from "./flower";
import { CountSheet, GoalSheet, InstallSheet } from "./sheets";
import { CheckMark, cx, rowClass, TextButton } from "./ui";

const list = (names: string[]) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

export function Today({ openSettings, openRecap }: { openSettings: () => void; openRecap: () => void }) {
  const { me, circle, members, goals, entries, cheers, today, day, setDay, setTab, setValue } = useApp();
  const [count, setCount] = useState<GoalCard | null>(null);
  const [edit, setEdit] = useState<{ open: boolean; goal: Goal | null }>({ open: false, goal: null });
  const [install, setInstall] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  useEffect(() => { setShowInstall(!isInstalled() && !localStorage.getItem("baddies-install-hidden")); }, []);

  const mine = me!.id, c = circle!, tone = colorOf(me!.color);
  const self = members.find((m) => m.id === mine);
  const petals = petalsOf(entries, mine, day, c), done = coreDone(entries, mine, day), full = done === 4;
  const n = dayNumber(c, day), over = isOver(c, day), firstDay = self ? firstDayFor(c, self) : c.start_date;
  const cards = coreCards(c);

  // The flower only turns when a tap finishes the day, not when opening a day that’s already full.
  const [party, setParty] = useState(0);
  const last = useRef({ day, done });
  useEffect(() => {
    if (last.current.day === day && last.current.done === 3 && done === 4) { setParty((p) => p + 1); navigator.vibrate?.([14, 60, 24]); }
    last.current = { day, done };
  }, [day, done]);

  const personal = goals.filter((g) => g.user_id === mine && !g.archived).map(personalCard);
  const alsoDone = members.filter((m) => m.id !== mine && coreDone(entries, m.id, today) === 4).map((m) => m.name);
  const received = cheers.filter((x) => x.to_user === mine && toDay(new Date(x.created_at)) === today).slice(0, 3);
  const tapPetal = (i: number) => {
    const card = cards[i];
    if (card.unit) setCount(card);
    else { navigator.vibrate?.(12); setValue(card, entryOf(entries, mine, day, CORE[i])?.done ? 0 : card.target); }
  };
  const arrow = "press grid size-11 place-items-center disabled:!opacity-25";

  return (
    <div className="scroll-area h-full pb-8">
      <div className="relative isolate overflow-hidden transition-colors duration-500" style={{ background: tone.t, color: full ? tone.on : "var(--ink)" }}>
        <span aria-hidden className="flood absolute inset-0 -z-10" data-on={full || undefined} style={{ background: tone.a }} />
        <header className="under-bar flex items-center justify-between gap-3 px-6">
          <h1 className="font-semibold">{n < 1 ? `Starts ${formatDay(c.start_date, { weekday: "long", month: "short", day: "numeric" })}` : `Day ${n}${c.length_days && !over ? ` of ${c.length_days}` : ""}`}</h1>
          <TextButton onClick={openSettings} aria-label="Your profile and settings">Profile</TextButton>
        </header>
        <div className="mt-1 flex justify-center"><div key={party} className={cx("aspect-square h-[clamp(200px,36dvh,310px)]", party > 0 && "bloom")}>
          <Flower petals={petals} tone={full ? { ...tone, a: tone.t } : tone} empty={full ? tone.a : "rgb(255 255 255 / .72)"} size="100%" detail onPetal={tapPetal} />
        </div></div>
        <div className="flex items-center justify-between px-3 pb-2 pt-3">
          <button type="button" aria-label="Day before" disabled={day <= firstDay} onClick={() => setDay(addDays(day, -1))} className={arrow}><ChevronLeft size={22} strokeWidth={1.8} /></button>
          <p aria-live="polite">{day === today ? "Today, " : day === addDays(today, -1) ? "Yesterday, " : ""}{formatDay(day, { weekday: day >= addDays(today, -1) ? undefined : "long", month: "short", day: "numeric" })}</p>
          <button type="button" aria-label="Day after" disabled={day >= today} onClick={() => setDay(addDays(day, 1))} className={arrow}><ChevronRight size={22} strokeWidth={1.8} /></button>
        </div>
      </div>

      <section className="px-6 pt-6" aria-label="Shared goals">
        <h2 className="display title">{full ? (n >= 1 ? `Day ${n} is in bloom` : "In full bloom") : petalsToGo(done)}</h2>
        {full && day === today && alsoDone.length > 0 && <p className="mt-1 text-soft">{list(alsoDone)} finished too.</p>}
        <div className="mt-4">{cards.map((card) => <Row key={card.key} card={card} openCount={() => setCount(card)} />)}</div>
      </section>

      {received.length > 0 && day === today && (
        <section className="px-6 pt-8" aria-label="Flowers for you">
          <h2 className="display title mb-4">Flowers for you</h2>
          {received.map((x) => { const from = members.find((m) => m.id === x.from_user); return (
            <button key={x.id} type="button" onClick={() => setTab("circle")} className={cx(rowClass, "w-full py-3 text-left")}><Avatar name={from?.name ?? "?"} color={from?.color ?? "olive"} size={38} /><span className="min-w-0 flex-1 break-words">{x.note || `From ${from?.name ?? "someone"}`}{x.note && <span className="block text-[15px] text-soft">{from?.name ?? "Someone"}</span>}</span></button>
          ); })}
        </section>
      )}

      {isOver(c, today) && day === today && (
        <section className="px-6 pt-8"><h2 className="display title">{c.length_days} days, done</h2><p className="mb-1 mt-1 text-soft">Start a new round any time from your circle’s settings.</p><TextButton onClick={openRecap}>Look back at the week</TextButton></section>
      )}

      <section className="px-6 pt-8" aria-label="Your own goals">
        <div className="mb-3 flex items-center justify-between"><h2 className="display title">Just for you</h2><TextButton onClick={() => setEdit({ open: true, goal: null })} aria-label="Add a goal of your own">Add</TextButton></div>
        {personal.map((card) => <Row key={card.key} card={card} openCount={() => setCount(card)} onEdit={() => setEdit({ open: true, goal: card.goal! })} />)}
        {!personal.length && <p className="text-soft">Anything you want to keep up. It’s private unless you share it.</p>}
      </section>

      {showInstall && (
        <section className="px-6 pt-8"><h2 className="display title">Keep it on your home screen</h2><p className="mt-1 text-soft">It opens like an app and can remind you in the evening.</p>
          <div className="mt-1 flex gap-6"><TextButton onClick={() => setInstall(true)}>Show me how</TextButton><TextButton className="!text-soft" onClick={() => { localStorage.setItem("baddies-install-hidden", "1"); setShowInstall(false); }}>Not now</TextButton></div></section>
      )}

      <CountSheet card={count} onClose={() => setCount(null)} />
      <GoalSheet open={edit.open} goal={edit.goal} onClose={() => setEdit((e) => ({ ...e, open: false }))} />
      <InstallSheet open={install} onClose={() => setInstall(false)} />
    </div>
  );
}

/** One goal on one line. Shared goals show which petal they fill. */
function Row({ card, openCount, onEdit }: { card: GoalCard; openCount: () => void; onEdit?: () => void }) {
  const { me, day, entries, setValue } = useApp();
  const tone = colorOf(me!.color);
  const e = entryOf(entries, me!.id, day, card.key);
  const value = e?.value ?? 0, done = e?.done ?? false, counts = card.target !== 1 || card.unit !== "";
  const toggle = () => { navigator.vibrate?.(12); setValue(card, done ? 0 : card.target); };
  const hint = counts ? `${value} of ${card.target} ${card.unit}` : card.hint;
  return (
    <div className={rowClass}>
      {card.core && <Flower petals={onePetal(card.core)} tone={done ? tone : { ...tone, a: `color-mix(in srgb, ${tone.a} 48%, ${tone.t})`, d: `color-mix(in srgb, ${tone.a} 48%, ${tone.t})` }} size={34} />}
      <button type="button" onClick={counts ? openCount : toggle} aria-pressed={counts ? undefined : done} className="min-w-0 flex-1 self-stretch py-2.5 text-left">
        <span className={cx("line-clamp-2 leading-snug transition-colors", done && "text-soft")}>{card.title}</span>
        {hint && <span className="block text-[15px] tabular-nums text-soft">{hint}</span>}
      </button>
      {onEdit && <button type="button" onClick={onEdit} aria-label={`Edit ${card.title}`} className="press grid size-11 shrink-0 place-items-center text-soft"><Pencil size={17} strokeWidth={1.8} /></button>}
      {counts && !done ? <TextButton onClick={() => { navigator.vibrate?.(8); setValue(card, value + card.step); }} className="min-w-11 text-right">+{card.step} {card.unit}</TextButton>
        : <button type="button" onClick={counts ? openCount : toggle} aria-label={done ? `${card.title}: done. Tap to change` : `Mark done: ${card.title}`} className="press -mr-2 grid size-11 shrink-0 place-items-center"><CheckMark done={done} color={tone.a} on={tone.on} /></button>}
    </div>
  );
}
