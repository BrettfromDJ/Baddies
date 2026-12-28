"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import apple from "@/charms/awards/apple.webp";
import bolt from "@/charms/awards/bolt.webp";
import bouquet from "@/charms/awards/bouquet.webp";
import butterfly from "@/charms/awards/butterfly.webp";
import cake from "@/charms/awards/cake.webp";
import camera from "@/charms/awards/camera.webp";
import can from "@/charms/awards/can.webp";
import chick from "@/charms/awards/chick.webp";
import cloud from "@/charms/awards/cloud.webp";
import clover3 from "@/charms/awards/clover3.webp";
import clover4 from "@/charms/awards/clover4.webp";
import comet from "@/charms/awards/comet.webp";
import cone from "@/charms/awards/cone.webp";
import crown from "@/charms/awards/crown.webp";
import cupcake from "@/charms/awards/cupcake.webp";
import diamond from "@/charms/awards/diamond.webp";
import disco from "@/charms/awards/disco.webp";
import dome from "@/charms/awards/dome.webp";
import flame from "@/charms/awards/flame.webp";
import gemring from "@/charms/awards/gemring.webp";
import gift from "@/charms/awards/gift.webp";
import key from "@/charms/awards/key.webp";
import ladybug from "@/charms/awards/ladybug.webp";
import lemon from "@/charms/awards/lemon.webp";
import letter from "@/charms/awards/letter.webp";
import medal from "@/charms/awards/medal.webp";
import moon from "@/charms/awards/moon.webp";
import owl from "@/charms/awards/owl.webp";
import peach from "@/charms/awards/peach.webp";
import polaroid from "@/charms/awards/polaroid.webp";
import pompom from "@/charms/awards/pompom.webp";
import rainbow from "@/charms/awards/rainbow.webp";
import rocket from "@/charms/awards/rocket.webp";
import shell from "@/charms/awards/shell.webp";
import sprout from "@/charms/awards/sprout.webp";
import sun from "@/charms/awards/sun.webp";
import sunflower from "@/charms/awards/sunflower.webp";
import swan from "@/charms/awards/swan.webp";
import tail from "@/charms/awards/tail.webp";
import teacup from "@/charms/awards/teacup.webp";
import teddy from "@/charms/awards/teddy.webp";
import trophy from "@/charms/awards/trophy.webp";
import winged from "@/charms/awards/winged.webp";
import worm from "@/charms/awards/worm.webp";
import { AWARDS, awardOf, earnedBy, factsFor, SHELVES, type Award, type Facts } from "@/lib/awards";
import { formatDay, toDay } from "@/lib/dates";
import { matchBar } from "@/lib/skin";
import { useApp } from "@/lib/store";
import { burst, rise } from "./charm/fx";
import { usePhotosOn } from "./moments";
import { Button, cx } from "./ui";

const PICTURE: Record<string, { src: string }> = { apple, bolt, bouquet, butterfly, cake, camera, can, chick, cloud, clover3, clover4, comet, cone, crown, cupcake, diamond, disco, dome, flame, gemring, gift, key, ladybug, lemon, letter, medal, moon, owl, peach, polaroid, pompom, rainbow, rocket, shell, sprout, sun, sunflower, swan, tail, teacup, teddy, trophy, winged, worm };
const useBox = create<{ open: boolean }>(() => ({ open: false }));
export const openCharms = () => useBox.setState({ open: true });

export const pictureOf = (id: string) => PICTURE[id].src;

export function AwardCharm({ id, earned = true, className }: { id: string; earned?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={PICTURE[id]?.src} alt="" draggable={false} loading="lazy" decoding="async" className={cx(className, !earned && "not-yet")} />;
}

const localKey = (me: string) => `bloom-charms-${me}`;
const readLocal = (me: string): string[] | null => { try { return JSON.parse(localStorage.getItem(localKey(me)) ?? "null"); } catch { return null; } };

/** What I’ve earned: everything saved, plus anything earned this minute. A charm is never taken back. */
export function useMyCharms() {
  const { me, entries, circle, members, cheers, messages, moments, counts, earned, today } = useApp();
  const photos = usePhotosOn();
  const facts = useMemo(() => factsFor(me!.id, { entries, circle: circle!, members, cheers, messages, moments, counts, today }), [me, entries, circle, members, cheers, messages, moments, counts, today]);
  return useMemo(() => {
    const saved = new Map((earned ?? []).filter((e) => e.user_id === me!.id).map((e) => [e.kind, e.earned_at]));
    const now = earnedBy(facts), local = typeof window === "undefined" ? [] : readLocal(me!.id) ?? [];
    const have = new Set([...saved.keys(), ...now, ...local]);
    const all = AWARDS.filter((a) => photos || !a.photo || have.has(a.id));
    return { facts, saved, now, have, all, got: all.filter((a) => have.has(a.id)).length };
  }, [facts, earned, me, photos]);
}

const left = (a: Award, f: Facts) => a.need - Math.min(a.need, a.have(f));

/** Progress screen: your newest charms, and what’s closest. */
export function CharmShelf() {
  const { have, saved, facts, all, got } = useMyCharms();
  const newest = all.filter((a) => have.has(a.id)).sort((a, b) => (saved.get(b.id) ?? "9").localeCompare(saved.get(a.id) ?? "9")).slice(0, 4);
  const next = all.filter((a) => !have.has(a.id) && !a.secret).sort((a, b) => left(a, facts) / a.need - left(b, facts) / b.need || a.need - b.need).slice(0, 3);
  return (
    <section className="px-4 pt-10" aria-label="Your charms">
      <div className="flex items-end justify-between gap-3"><h2 className="display title">Your charms</h2><button type="button" className="pill press" onClick={openCharms}>See all {all.length}</button></div>
      <p className="mt-1 text-soft">{got ? `${got} earned so far` : "Finish a goal to earn your first one"}</p>
      {newest.length > 0 && <div className="glow panel mt-4 grid grid-cols-4 gap-1 rounded-[16px] px-2 py-3">{newest.map((a) => <button key={a.id} type="button" onClick={(e) => burst(e.currentTarget, { count: 8, power: 0.8 })} className="press flex flex-col items-center text-center"><AwardCharm id={a.id} className="w-full" /><span className="mt-1 text-[12.5px] font-semibold leading-tight text-ink">{a.title}</span></button>)}</div>}
      {next.length > 0 && <h3 className="mb-1 mt-6 font-semibold">Almost yours</h3>}
      {next.map((a) => (
        <div key={a.id} className="flex items-center gap-3 py-2">
          <AwardCharm id={a.id} earned={false} className="size-14 shrink-0" />
          <div className="min-w-0 flex-1"><p className="flex items-baseline justify-between gap-2"><span className="font-semibold">{a.title}</span><span className="shrink-0 text-sm tabular-nums text-soft">{a.need > 1 ? `${Math.min(a.need, a.have(facts))} of ${a.need}` : ""}</span></p><p className="text-sm text-soft">{a.how}</p>
            {a.need > 1 && <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-2"><div className="goal-bar h-full rounded-full bg-pink" style={{ width: `${(Math.min(a.need, a.have(facts)) / a.need) * 100}%` }} /></div>}</div>
        </div>
      ))}
    </section>
  );
}

/** Someone else’s charms, in their sheet. */
export function TheirCharms({ user }: { user: string }) {
  const earned = useApp((s) => s.earned);
  const list = (earned ?? []).filter((e) => e.user_id === user && awardOf(e.kind));
  const [on, setOn] = useState("");
  if (!list.length) return null;
  return (
    <div className="mt-6">
      <p className="flex items-baseline justify-between gap-3"><span className="font-semibold">{list.length} {list.length === 1 ? "charm" : "charms"}</span><span className="text-sm text-soft" aria-live="polite">{awardOf(on)?.title}</span></p>
      <div className="no-bar -mx-5 mt-1 flex gap-1 overflow-x-auto px-4">{list.map((e) => <button key={e.kind} type="button" aria-label={awardOf(e.kind)!.title} onClick={() => setOn(e.kind)} className="press shrink-0"><AwardCharm id={e.kind} className="size-16" /></button>)}</div>
    </div>
  );
}

/** Sits once at the top of the app: the full collection, and the moment a new charm is earned. */
export function Charms() {
  const open = useBox((s) => s.open);
  return <><Earning /><AnimatePresence>{open && <Collection onClose={() => useBox.setState({ open: false })} />}</AnimatePresence></>;
}

function Collection({ onClose }: { onClose: () => void }) {
  const { have, saved, facts, all, got } = useMyCharms();
  const [on, setOn] = useState<Award | null>(null);
  useEffect(() => {
    matchBar();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => { removeEventListener("keydown", esc); matchBar(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const mine = on && have.has(on.id), when = on && saved.get(on.id);
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label="All charms" className="fixed inset-0 z-[35] mx-auto max-w-[480px] bg-paper" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", bounce: 0, duration: 0.5 }}>
      <div className="scroll-area h-full pb-[calc(env(safe-area-inset-bottom)+40px)]">
        <header data-top className="glow panel px-5 pb-6 pt-[calc(env(safe-area-inset-top)+16px)]">
          <h1 className="display hero !text-ink">Your charms</h1>
          <p className="mt-1 pr-12 font-medium">{got} of {all.length} earned. They’re yours to keep, even if a streak ends.</p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/60"><div className="h-full rounded-full bg-[var(--neon,var(--pink))]" style={{ width: `${(got / all.length) * 100}%` }} /></div>
        </header>
        {SHELVES.map((s) => {
          const list = s.awards.filter((a) => all.includes(a));
          return (
            <section key={s.title} className="px-4 pt-8" aria-label={s.title}>
              <h2 className="display title flex items-baseline justify-between">{s.title}<span className="font-sans text-sm font-medium tracking-normal text-soft">{list.filter((a) => have.has(a.id)).length} of {list.length}</span></h2>
              <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-5">
                {list.map((a) => {
                  const ok = have.has(a.id), hide = a.secret && !ok, k = Math.min(a.need, a.have(facts));
                  return (
                    <button key={a.id} type="button" onClick={() => setOn(a)} aria-label={hide ? "A surprise charm" : `${a.title}, ${ok ? "earned" : a.how}`} className="press flex flex-col items-center text-center">
                      <span className="relative block w-[84%]"><AwardCharm id={a.id} earned={ok} className={cx("w-full", hide && "blur-[7px]")} />{hide && <span className="display absolute inset-0 grid place-items-center text-[40px]">?</span>}</span>
                      <span className="mt-1 text-[13.5px] font-semibold leading-tight">{hide ? "Surprise" : a.title}</span>
                      {!ok && !hide && <span className="mt-0.5 text-xs tabular-nums text-soft">{a.need > 1 ? `${k} of ${a.need}` : "Not yet"}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <button type="button" onClick={onClose} aria-label="Close" className="press absolute right-3 top-[calc(env(safe-area-inset-top)+12px)] grid size-11 place-items-center rounded-full bg-white"><X size={19} /></button>
      <AnimatePresence>
        {on && (
          <motion.div className="absolute inset-0 grid place-items-center bg-[rgb(72_24_154/0.42)] px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOn(null)}>
            <motion.div role="dialog" aria-label={on.secret && !mine ? "Surprise" : on.title} className="w-full max-w-[320px] rounded-[28px] bg-white p-6 text-center" initial={{ scale: 0.6, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0 }} transition={{ type: "spring", bounce: 0.4, duration: 0.6 }} onClick={(e) => e.stopPropagation()}>
              <button type="button" aria-label="Spin it" onClick={(e) => mine && burst(e.currentTarget, { count: 12 })} className="press block w-full"><AwardCharm id={on.id} earned={Boolean(mine)} className={cx("swing mx-auto w-[74%]", on.secret && !mine && "blur-[10px]")} /></button>
              <h2 className="display title mt-3">{on.secret && !mine ? "A surprise" : on.title}</h2>
              <p className="mt-1 text-soft">{on.secret && !mine ? "Keep going. You’ll find out." : on.how}</p>
              {mine ? <p className="mt-3 text-sm font-semibold">{when ? `Earned ${formatDay(toDay(new Date(when)), { month: "long", day: "numeric" })}` : "Earned"}</p>
                : !on.secret && on.need > 1 && <><div className="mt-4 h-2.5 overflow-hidden rounded-full bg-cream-2"><div className="goal-bar h-full rounded-full bg-pink" style={{ width: `${(Math.min(on.need, on.have(facts)) / on.need) * 100}%` }} /></div><p className="mt-2 text-sm font-semibold tabular-nums">{Math.min(on.need, on.have(facts))} of {on.need}</p></>}
              <Button kind="cream" className="mt-5" onClick={() => setOn(null)}>Close</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body,
  );
}

/** Notices new charms, saves them, and shows them once nothing else is on screen. */
function Earning() {
  const { me, earned, earn } = useApp();
  const { now, saved } = useMyCharms();
  const [show, setShow] = useState<string[]>([]);
  // Earned, but not shown yet because something else was on screen.
  const waiting = useRef(new Set<string>());
  const mine = now.join(), kept = [...saved.keys()].join();
  useEffect(() => {
    // A second’s wait, so a goal tapped by accident and undone doesn’t count.
    let t: ReturnType<typeof setTimeout>;
    const look = () => {
      const ids = mine ? mine.split(",") : [], have = new Set(kept ? kept.split(",") : []);
      const unsaved = ids.filter((id) => !have.has(id));
      const local = readLocal(me!.id) ?? [];
      const added = unsaved.filter((id) => !local.includes(id) && !waiting.current.has(id));
      added.forEach((id) => waiting.current.add(id));
      if (earned && unsaved.length) earn(unsaved, added);
      const fresh = [...waiting.current];
      if (fresh.length) {
        if (document.querySelector('[role="dialog"]') || document.hidden) { t = setTimeout(look, 700); return; }
        waiting.current.clear();
        setShow(fresh);
      }
      try { localStorage.setItem(localKey(me!.id), JSON.stringify([...new Set([...local, ...have, ...ids])])); } catch { /* shows again next time */ }
    };
    t = setTimeout(look, 1600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, kept, me?.id, earned === null]);
  return <AnimatePresence>{show.length > 0 && <Unlocked ids={show} onClose={() => setShow([])} />}</AnimatePresence>;
}

function Unlocked({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const one = ids.length === 1 ? awardOf(ids[0]) : null;
  const pic = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = [setTimeout(() => pic.current && burst(pic.current, { count: 22, power: 1.25 }), 650), setTimeout(() => rise(null, 12), 900)];
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    return () => { t.forEach(clearTimeout); removeEventListener("keydown", esc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label={one ? `New charm: ${one.title}` : `${ids.length} new charms`} className="fixed inset-0 z-[55] mx-auto grid max-w-[480px] place-items-center bg-[rgb(72_24_154/0.42)] px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="glow panel w-full rounded-[28px] px-5 pb-5 pt-6 text-center" onClick={(e) => e.stopPropagation()} initial={{ scale: 0.5, y: 80 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, y: 40 }} transition={{ type: "spring", bounce: 0.4, duration: 0.7 }}>
        <p className="font-semibold">{one ? "New charm" : "New charms"}</p>
        <div ref={pic} className={cx("mx-auto", one ? "w-[72%]" : "no-bar mt-3 grid max-h-[42dvh] grid-cols-3 gap-2 overflow-y-auto")}>
          {ids.map((id, i) => (
            <motion.button key={id} type="button" aria-label={awardOf(id)!.title} onClick={(e) => burst(e.currentTarget, { count: 10 })} initial={{ scale: 0, rotate: -200, y: -80 }} animate={{ scale: 1, rotate: 0, y: 0 }} transition={{ type: "spring", bounce: 0.45, duration: 1, delay: 0.25 + Math.min(i, 9) * 0.09 }}>
              <AwardCharm id={id} className={cx("w-full", one && "swing")} />{!one && <span className="block text-[12.5px] font-semibold leading-tight">{awardOf(id)!.title}</span>}
            </motion.button>
          ))}
        </div>
        <h2 className="display hero mt-3 !text-ink">{one ? one.title : `${ids.length} charms for you`}</h2>
        <p className="mt-1.5 text-[17px] font-medium">{one ? one.how : "For everything you’ve already done."}</p>
        <Button className="mt-5" onClick={onClose}>Love it</Button>
        <button type="button" className="mt-1 p-3 text-sm font-semibold" onClick={() => { onClose(); openCharms(); }}>See all my charms</button>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
