"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CORE } from "@/lib/goals";
import { matchBar } from "@/lib/skin";
import { useApp } from "@/lib/store";
import type { Cheer } from "@/lib/types";
import { Avatar, Button } from "../ui";
import { burst, rise } from "./fx";
import { Big, GOAL_CHARM } from "./kit";
import { Spin, type SpinHandle, type Spins } from "./toy";

const pop = (delay: number) => ({ initial: { scale: 0, y: 60 }, animate: { scale: 1, y: 0 }, transition: { type: "spring", bounce: 0.5, duration: 0.8, delay } }) as const;

/** The finale: all four goals done. */
export function DayClosed({ n, text, onClose, next }: { n: number; text: string; onClose: () => void; next?: { label: string; go: () => void } }) {
  const charms = useRef<(SpinHandle | null)[]>([]);
  useEffect(() => {
    matchBar();
    const t = [setTimeout(() => rise(null, 22), 500), setTimeout(() => charms.current.forEach((c, i) => setTimeout(() => c?.spin(2), i * 140)), 1000)];
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => { t.forEach(clearTimeout); removeEventListener("keydown", esc); matchBar(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label="All four goals done" data-top className="glow fixed inset-0 z-[60] mx-auto flex max-w-[480px] flex-col justify-between pb-[calc(env(safe-area-inset-bottom)+20px)] pt-[calc(env(safe-area-inset-top)+28px)]"
      initial={{ clipPath: "circle(0% at 50% 60%)" }} animate={{ clipPath: "circle(120% at 50% 60%)" }} exit={{ opacity: 0, scale: 1.06 }} transition={{ duration: 0.55, ease: [0.5, 0, 0.2, 1] }}>
      <div className="px-3">
        <Big text={n >= 1 ? `DAY ${n}` : "DONE"} delay={0.35} />
      </div>
      <div className="mx-auto grid w-[88%] max-w-[calc(46dvh)] grid-cols-2 gap-1">
        {CORE.map((g, i) => <motion.button key={g} type="button" tabIndex={-1} aria-hidden onClick={(e) => { charms.current[i]?.spin(2); burst(e.currentTarget, { count: 8 }); }} {...pop(0.45 + i * 0.12)}><Spin of={GOAL_CHARM[g] as Spins} ref={(h) => { charms.current[i] = h; }} className="w-full" /></motion.button>)}
      </div>
      <motion.div className="px-5" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", bounce: 0.3, duration: 0.7, delay: 0.95 }}>
        <h2 className="display hero !text-ink">All four, done</h2>
        <p className="mb-5 mt-2 text-[17px] font-medium">{text}</p>
        {next && <Button className="mb-2" onClick={() => { next.go(); onClose(); }}>{next.label}</Button>}
        <Button kind="white" onClick={onClose}>Keep going</Button>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

const SEEN = "bloom-cheers-seen";
/** A cheer sent to you since you last looked. */
export function useNewCheer() {
  const cheers = useApp((s) => s.cheers), me = useApp((s) => s.me?.id);
  const [fresh, setFresh] = useState<{ cheer: Cheer; more: number } | null>(null);
  useEffect(() => {
    if (!me) return;
    const key = `${SEEN}-${me}`;
    const mine = cheers.filter((c) => c.to_user === me && c.from_user !== me).sort((a, b) => b.created_at.localeCompare(a.created_at));
    let seen: string | null = null;
    try { seen = localStorage.getItem(key); localStorage.setItem(key, mine[0] && mine[0].created_at > (seen ?? "") ? mine[0].created_at : seen ?? "0"); } catch { return; }
    if (seen === null) return; // the first visit: everything here is old news
    const news = mine.filter((c) => c.created_at > seen!);
    if (news.length) setFresh({ cheer: news[0], more: news.length - 1 });
  }, [cheers, me]);
  return [fresh, () => setFresh(null)] as const;
}

/** Someone cheered you: their emoji lands on the screen. */
export function CheerLands({ cheer, more, onClose, onOpen }: { cheer: Cheer; more: number; onClose: () => void; onOpen: () => void }) {
  const from = useApp((s) => s.members.find((m) => m.id === cheer.from_user));
  const face = useRef<HTMLButtonElement>(null);
  useEffect(() => { const t = setTimeout(() => rise(cheer.emoji, 16), 250); return () => clearTimeout(t); }, [cheer]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [onClose]);
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label={`${from?.name ?? "Someone"} cheered you`} className="fixed inset-0 z-[55] mx-auto grid max-w-[480px] place-items-center bg-[rgb(72_24_154/0.42)] px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="glow w-full rounded-[28px] px-5 pb-5 pt-2 text-center" onClick={(e) => e.stopPropagation()} initial={{ scale: 0.5, y: 80, rotate: -6 }} animate={{ scale: 1, y: 0, rotate: 0 }} exit={{ scale: 0.8, y: 40 }} transition={{ type: "spring", bounce: 0.45, duration: 0.75 }}>
        <motion.button ref={face} type="button" aria-label={`${cheer.emoji}. Tap for more`} onClick={() => face.current && burst(face.current, { emoji: cheer.emoji, count: 14 })} className="press block w-full pt-4 text-[112px] leading-[1.15]" animate={{ rotate: [0, -9, 8, -5, 0] }} transition={{ delay: 0.6, duration: 0.9, repeat: 2, repeatDelay: 1.4 }}>{cheer.emoji}</motion.button>
        <div className="mt-2 flex items-center justify-center gap-2"><Avatar id={from?.id} name={from?.name ?? "?"} color={from?.color ?? "olive"} size={44} /><h2 className="display title !text-ink">{from?.name ?? "Someone"} cheered you</h2></div>
        {cheer.note && <p className="mt-2 break-words text-[17px] font-medium">{cheer.note}</p>}
        {more > 0 && <p className="mt-1 text-sm">and {more} more {more === 1 ? "cheer" : "cheers"}</p>}
        <Button className="mt-5" onClick={onOpen}>Cheer someone back</Button>
        <button type="button" onClick={onClose} className="mt-1 p-3 text-sm font-semibold">Close</button>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
