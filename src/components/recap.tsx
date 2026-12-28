"use client";

import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { addDays, formatDay, startOfWeek } from "@/lib/dates";
import { coreDone } from "@/lib/goals";
import { weeklyRecap } from "@/lib/stats";
import { useApp } from "@/lib/store";
import { Avatar, colorOf, Flower, FULL, petalsOf, useBar } from "./flower";
import { Button } from "./ui";

/** The week in review, told as a few full-screen pages. Tap right to go on, left to go back. */
export function Recap({ onClose }: { onClose: () => void }) {
  const { me, circle, members, entries, cheers, today, setTab } = useApp();
  const [i, setI] = useState(0);
  const c = circle!, tone = colorOf(me!.color);
  const lastWeek = addDays(startOfWeek(today), -7);
  const week = addDays(lastWeek, 6) >= c.start_date ? lastWeek : startOfWeek(today);
  const r = useMemo(() => weeklyRecap(entries, c, members, cheers, week), [entries, c, members, cheers, week]);
  const range = `${formatDay(r.days[0], { month: "short", day: "numeric" })} to ${formatDay(r.days[6], { month: "short", day: "numeric" })}`;
  const big = "display text-[clamp(88px,28vw,120px)] !leading-none tabular-nums";
  // Big flowers in everyone's colors, falling off the edges.
  const crop = members.slice(0, 4), spots = [[-16, 22, 62], [52, 9, 72], [42, 44, 50], [-8, 50, 44]];
  const mine = r.days.filter((d) => coreDone(entries, me!.id, d) === 4).length;

  const slides: { bg: string; fg?: string; body: ReactNode; art?: ReactNode }[] = [
    {
      bg: "var(--leafy)",
      art: crop.map((m, k) => <span key={m.id} className="absolute aspect-square" style={{ left: `${spots[k][0]}%`, top: `${spots[k][1]}%`, width: `${spots[k][2]}%` }}><Flower petals={FULL} tone={colorOf(m.color)} size="100%" detail turn={k * 23} /></span>),
      body: <div className="mt-auto"><h2 className="display hero">{week === lastWeek ? "Last week in review" : "Your week so far"}</h2><p className="mt-3">{c.name}, {range}</p></div>,
    },
    {
      bg: "#fff",
      body: <div className="my-auto"><p className={big}>{r.goalsDone}</p><p className="mt-2">{r.goalsDone === 1 ? "petal" : "petals"} filled between you</p>
        <dl className="mt-10">{([["Pages read", r.pages], ["Workouts", r.workouts], ["Ounces of water", r.waterOz], ["Days in full bloom", r.fullDays]] as const).map(([l, n]) => <div key={l} className="flex justify-between border-t border-line py-3.5"><dt>{l}</dt><dd className="font-semibold tabular-nums">{n.toLocaleString()}</dd></div>)}</dl></div>,
    },
    {
      bg: "#fff",
      body: <div className="my-auto"><h2 className="display title">Something for everyone</h2>
        <ul className="scroll-area relative z-20 mt-5 max-h-[62dvh]">{r.awards.map((a) => <li key={a.member.id} className="flex items-center gap-4 border-t border-line py-3"><Avatar name={a.member.name} color={a.member.color} size={44} /><div className="min-w-0"><p className="font-semibold leading-snug">{a.title}</p><p className="truncate text-soft">{a.member.id === me!.id ? "You" : a.member.name}, {a.detail}</p></div></li>)}</ul></div>,
    },
    {
      bg: tone.t,
      body: <div className="my-auto"><h2 className="display title">Your week</h2>
        <div className="mt-8 grid grid-cols-4 gap-x-2 gap-y-6">{r.days.map((d, k) => <div key={d} className="text-center"><motion.div initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", bounce: 0.35, duration: 0.7, delay: 0.1 + k * 0.07 }}><Flower petals={petalsOf(entries, me!.id, d, c)} tone={tone} empty="rgb(255 255 255 / .72)" size="100%" detail /></motion.div><span className="mt-1.5 block text-[15px]" aria-hidden>{formatDay(d, { weekday: "short" })}</span><span className="sr-only">{formatDay(d, { weekday: "long" })}, {coreDone(entries, me!.id, d)} of 4</span></div>)}</div>
        <p className="mt-9">{mine ? `${mine} ${mine === 1 ? "day" : "days"} in full bloom.` : "Every petal counts. Next week is wide open."}</p></div>,
    },
    {
      bg: tone.a, fg: tone.on,
      art: <span className="absolute -right-[22%] top-[9%] aspect-square w-[92%]"><Flower petals={FULL} tone={{ ...tone, a: tone.t }} size="100%" detail turn={18} /></span>,
      body: <div className="mt-auto"><p className={big}>{r.cheers}</p><p className="mt-2">{r.cheers === 1 ? "flower" : "flowers"} sent to each other. {r.cheers ? "Keep them coming." : "Someone could use one this week."}</p>
        <Button className="relative z-20 mt-6" onClick={() => { setTab("chat"); onClose(); }}>Say well done in chat</Button></div>,
    },
  ];
  const next = () => (i < slides.length - 1 ? setI(i + 1) : onClose());
  const back = () => setI(Math.max(0, i - 1));
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") back(); };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });
  const s = slides[i], fg = s.fg ?? "var(--ink)";
  useBar(s.bg === "var(--leafy)" ? "#e4efe3" : s.bg);
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label="Weekly recap" className="fixed inset-0 z-50 mx-auto max-w-[480px] overflow-hidden" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", bounce: 0, duration: 0.5 }}>
      <AnimatePresence initial={false}>
        <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 isolate flex flex-col overflow-hidden px-6 pb-[calc(env(safe-area-inset-bottom)+32px)] pt-[calc(env(safe-area-inset-top)+72px)] text-[17px]" style={{ background: s.bg, color: fg }}>
          {s.art && <div aria-hidden className="absolute inset-0 -z-10">{s.art}</div>}
          <button type="button" aria-label="Back" onClick={back} className="absolute inset-y-0 left-0 z-10 w-1/3" />
          <button type="button" aria-label="Next" onClick={next} className="absolute inset-y-0 right-0 z-10 w-2/3" />
          {s.body}
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-6 z-20 flex items-center gap-3" style={{ top: "calc(env(safe-area-inset-top) + 14px)", color: fg }}>
        <div className="flex flex-1 gap-1.5" aria-hidden>{slides.map((_, k) => <span key={k} className="h-[3px] flex-1 rounded-full bg-current transition-opacity" style={{ opacity: k <= i ? 1 : 0.24 }} />)}</div>
        <button type="button" onClick={onClose} aria-label="Close" className="press -mr-3 grid size-11 place-items-center"><X size={24} strokeWidth={1.8} /></button>
      </div>
    </motion.div>,
    document.body,
  );
}
