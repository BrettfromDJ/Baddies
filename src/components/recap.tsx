"use client";

import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { addDays, formatDay, startOfWeek } from "@/lib/dates";
import { coreDone } from "@/lib/goals";
import { weeklyRecap } from "@/lib/stats";
import { useApp } from "@/lib/store";
import { Photo, PHOTOS, Stars } from "./art";
import { Avatar, Button } from "./ui";

/** The week in review, told as a few full-screen cards. Tap right to go on, left to go back. */
export function Recap({ onClose }: { onClose: () => void }) {
  const { me, circle, members, entries, cheers, today, setTab } = useApp();
  const [i, setI] = useState(0);
  const c = circle!;
  const lastWeek = addDays(startOfWeek(today), -7);
  const week = addDays(lastWeek, 6) >= c.start_date ? lastWeek : startOfWeek(today);
  const r = useMemo(() => weeklyRecap(entries, c, members, cheers, week), [entries, c, members, cheers, week]);
  const range = `${formatDay(r.days[0], { month: "short", day: "numeric" })} to ${formatDay(r.days[6], { month: "short", day: "numeric" })}`;
  const big = "text-butter display text-[clamp(88px,30vw,132px)] leading-[0.9] tabular-nums";

  const slides: { photo?: keyof typeof PHOTOS; bg: string; fg: string; body: ReactNode }[] = [
    {
      photo: "friends", bg: "", fg: "#fff",
      body: <><h2><span className="display block text-[clamp(60px,20vw,84px)] text-butter">Your week</span> <span className="display block text-[clamp(44px,14vw,60px)]">{week === lastWeek ? "together" : "so far"}</span></h2><p className="mb-[44dvh] mt-4 text-lg font-semibold">{c.name}, {range}</p></>,
    },
    {
      photo: "matcha", bg: "", fg: "var(--butter)",
      body: <><p className="text-lg font-semibold text-white">Between you, you finished</p><p className={`${big} my-3`}>{r.goalsDone}</p><p className="display text-[36px] text-white">{r.goalsDone === 1 ? "goal" : "goals"}</p>
        <dl className="mt-10 grid grid-cols-2 gap-x-4 gap-y-6 text-white">{([[r.pages, "pages read"], [r.workouts, "workouts"], [r.waterOz, "oz of water"], [r.fullDays, "full days closed"]] as const).map(([n, l]) => <div key={l} className="flex flex-col-reverse"><dt className="text-white">{l}</dt><dd className="display text-[36px]">{n.toLocaleString()}</dd></div>)}</dl></>,
    },
    {
      bg: "var(--pink)", fg: "var(--ink)",
      body: <><h2 className="display text-[46px]">A gold star for everyone</h2>
        <ul className="scroll-area mt-7 max-h-[56dvh] space-y-4">{r.awards.map((a) => <li key={a.member.id} className="flex items-center gap-4"><Avatar name={a.member.name} color={a.member.color === "pink" ? "gold" : a.member.color} size={52} /><div className="min-w-0"><p className="display text-[24px]">{a.title}</p><p className="mt-1 truncate">{a.member.id === me!.id ? "You" : a.member.name}, {a.detail}</p></div></li>)}</ul></>,
    },
    {
      bg: "var(--sky)", fg: "var(--ink)",
      body: <><h2 className="display text-[46px]">And here&rsquo;s your week</h2>
        <div className="mt-9 flex h-52 items-end gap-2">{r.days.map((d) => { const k = coreDone(entries, me!.id, d); return <div key={d} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><motion.div initial={{ height: 0 }} animate={{ height: `${10 + k * 20}%` }} transition={{ type: "spring", bounce: 0.2, duration: 0.8 }} className="w-full rounded-2xl" style={{ background: k === 4 ? "var(--butter-2)" : "rgb(255 255 255 / .6)" }} /><span className="text-sm">{formatDay(d, { weekday: "narrow" })}</span><span className="sr-only">{k} of 4</span></div>; })}</div>
        <p className="mt-7 text-lg">{(() => { const n = r.days.filter((d) => coreDone(entries, me!.id, d) === 4).length; return n ? `You closed ${n} ${n === 1 ? "day" : "days"}. The gold ones are all yours.` : "Every goal you checked off counts. Next week is wide open."; })()}</p></>,
    },
    {
      photo: "hands", bg: "", fg: "#fff",
      body: <><p className="text-lg font-semibold">You all sent</p><p className={`${big} my-3`}>{r.cheers}</p><p className="display text-[36px]">{r.cheers === 1 ? "cheer" : "cheers"}</p><p className="mt-5 text-lg">{r.cheers ? "Keep them coming." : "Someone could use one this week."}</p>
        <Button kind="white" className="relative z-20 mt-9" onClick={() => { setTab("chat"); onClose(); }}>Say well done in chat</Button></>,
    },
  ];
  const next = () => (i < slides.length - 1 ? setI(i + 1) : onClose());
  const back = () => setI(Math.max(0, i - 1));
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") back(); };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });
  const s = slides[i];
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label="Weekly recap" className="fixed inset-0 z-50 mx-auto max-w-[480px] overflow-hidden" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", bounce: 0, duration: 0.5 }}>
      <AnimatePresence initial={false}>
        <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 isolate flex flex-col justify-center px-7 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[calc(env(safe-area-inset-top)+72px)]" style={{ background: s.bg, color: s.fg }}>
          {s.photo ? <Photo of={s.photo} dim={s.photo === "friends" ? 0.3 : 0.46} words={s.photo === "friends" ? "top" : "all"} className="!absolute inset-0 -z-10" /> : <Stars at={[[80, 13, 34, "#fff", 12], [68, 18, 18, "var(--butter)", -10], [8, 88, 26, "#fff", -14], [84, 90, 16, "var(--butter)", 8]]} />}
          <button type="button" aria-label="Back" onClick={back} className="absolute inset-y-0 left-0 z-10 w-1/3" />
          <button type="button" aria-label="Next" onClick={next} className="absolute inset-y-0 right-0 z-10 w-2/3" />
          <motion.div initial={{ y: 18 }} animate={{ y: 0 }} transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} className={s.photo && "on-photo"}>{s.body}</motion.div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-5 z-20 flex items-center gap-3" style={{ top: "calc(env(safe-area-inset-top) + 14px)", color: s.fg }}>
        <div className="flex flex-1 gap-1.5" aria-hidden>{slides.map((_, k) => <span key={k} className="h-1 flex-1 rounded-full bg-current transition-opacity" style={{ opacity: k <= i ? 1 : 0.28 }} />)}</div>
        <button type="button" onClick={onClose} aria-label="Close" className="press grid size-11 place-items-center"><X size={24} /></button>
      </div>
    </motion.div>,
    document.body,
  );
}
