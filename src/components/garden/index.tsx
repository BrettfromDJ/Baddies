"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import blossomtree from "@/charms/flowers/blossomtree.webp";
import bigbud from "@/charms/flowers/bigbud.webp";
import bud from "@/charms/flowers/bud.webp";
import candyrose from "@/charms/flowers/candyrose.webp";
import eat from "@/charms/flowers/eat.webp";
import heartbell from "@/charms/flowers/heartbell.webp";
import moonpearl from "@/charms/flowers/moonpearl.webp";
import read from "@/charms/flowers/read.webp";
import starlily from "@/charms/flowers/starlily.webp";
import sunburst from "@/charms/flowers/sunburst.webp";
import water from "@/charms/flowers/water.webp";
import workout from "@/charms/flowers/workout.webp";
import { formatDay } from "@/lib/dates";
import { gardenPlan, RARE, type Plant, type RareKind } from "@/lib/garden";
import { CORE_LABEL, coreDone } from "@/lib/goals";
import { matchBar } from "@/lib/skin";
import { useApp } from "@/lib/store";
import type { Member } from "@/lib/types";
import { burst } from "../charm/fx";
import { MemberSheet, plural } from "../sheets";
import { Avatar, cx } from "../ui";
import type { GardenScene } from "./scene";

export const FLOWERS: Record<Plant["kind"], { src: string }> = { eat, water, workout, read, bud, bigbud, heartbell, starlily, moonpearl, sunburst, candyrose, blossomtree };
const useOpen = create<{ open: boolean }>(() => ({ open: false }));
export const openGarden = () => useOpen.setState({ open: true });
const SEEN = "bloom-garden-seen";

function usePlan() {
  const { entries, circle, members, today } = useApp();
  return useMemo(() => gardenPlan(entries, circle!, members, today), [entries, circle, members, today]);
}
/** The 3D part is a separate download, fetched the first time a garden is on screen. */
const load = () => import("./scene").then((m) => m.garden());

/** A still picture of the garden as it is now. Shows flowers instead where 3D isn’t possible. */
function GardenPicture({ active, className }: { active: boolean; className?: string }) {
  const plan = usePlan(), open = useOpen((s) => s.open);
  const pic = useRef<HTMLCanvasElement>(null), [ready, setReady] = useState(false), [off, setOff] = useState(false);
  useEffect(() => {
    if (!active || open) return;
    let gone = false;
    const t = setTimeout(() => load().then((g) => {
      const c = pic.current;
      if (gone || !c?.clientWidth) return;
      g.set(plan, null);
      g.snapshot(c, c.clientWidth, c.clientHeight);
      c.dataset.drawn = "1";
      setReady(true);
    }).catch(() => setOff(true)), pic.current?.dataset.drawn ? 700 : 250);
    return () => { gone = true; clearTimeout(t); };
  }, [plan, active, open]);
  if (off) return <span className="flex justify-center gap-1 px-5 pb-6 pt-3">{(["eat", "water", "workout", "read"] as const).map((k) => <Flower key={k} kind={k} className="w-1/4" />)}</span>;
  return <canvas ref={pic} aria-hidden className={cx("block transition-[opacity,scale] duration-700", className, ready ? "opacity-100" : "scale-90 opacity-0")} />;
}

function useGrown() {
  const plan = usePlan();
  return plan.flowers ? `${plural(plan.flowers, "flower")}${plan.rares.length ? `, ${plural(plan.rares.length, "rare bloom")}` : " and growing"}` : "Finish a goal to plant the first flower";
}

/** The Circle screen’s window onto the garden. */
export function GardenCard({ active }: { active: boolean }) {
  const grown = useGrown();
  return (
    <section className="px-4 pt-7" aria-label="Your garden">
      <button type="button" onClick={openGarden} className="glow panel press relative block w-full overflow-hidden rounded-[16px] text-left">
        <span className="block px-5 pt-5"><span className="display title block !text-ink">Your garden</span><span className="mt-1 block font-medium">{grown}</span></span>
        <GardenPicture active={active} className="-mt-6 aspect-[1.3] w-full" />
        <span className="pill absolute bottom-4 left-5">Step inside</span>
      </button>
    </section>
  );
}

/** The garden as the top of the Circle screen, edge to edge. */
export function GardenHero({ active }: { active: boolean }) {
  const grown = useGrown();
  return (
    <button type="button" onClick={openGarden} aria-label={`Your garden: ${grown}. Step inside`} className="relative block w-full pb-5 text-left">
      <span className="hello-float block"><GardenPicture active={active} className="-ml-[7%] -mt-11 aspect-[1.26] w-[114%] max-w-none" /></span>
      <span className="relative -mt-1 flex items-center justify-between gap-3 px-4"><span className="text-balance font-medium">{grown}</span><span className="pill press shrink-0">Step inside</span></span>
    </button>
  );
}

export function Flower({ kind, className }: { kind: Plant["kind"]; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={FLOWERS[kind].src} alt="" draggable={false} className={className} />;
}

/** Sits once at the top of the app, so any screen can open the garden. */
export function Garden() {
  const open = useOpen((s) => s.open);
  return <AnimatePresence>{open && <Inside onClose={() => useOpen.setState({ open: false })} />}</AnimatePresence>;
}

function Inside({ onClose }: { onClose: () => void }) {
  const { me, members, entries, today } = useApp();
  const plan = usePlan();
  const box = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), scene = useRef<GardenScene | null>(null);
  const [picked, setPicked] = useState<Plant | null>(null), [close, setClose] = useState(false), [cheer, setCheer] = useState<Member | null>(null), [fresh, setFresh] = useState(0), [off, setOff] = useState(false);
  const nameOf = (id: string | null) => (id === me!.id ? "You" : members.find((m) => m.id === id)?.name ?? "Someone");
  const behind = members.map((m) => ({ m, left: 4 - coreDone(entries, m.id, today) })).filter((x) => x.left > 0);
  const now = plan.plants.find((p) => p.key === picked?.key) ?? null;

  useEffect(() => {
    const el = box.current!;
    let gone = false, o: ResizeObserver | undefined;
    load().then((g) => {
      if (gone) return;
      const fit = () => g.size(el.clientWidth, el.clientHeight, (panel.current?.offsetHeight ?? 0) * 0.86);
      scene.current = g;
      g.canvas.className = "absolute inset-0 size-full touch-none";
      el.append(g.canvas);
      o = new ResizeObserver(() => el.clientWidth && fit());
      o.observe(el);
      if (panel.current) o.observe(panel.current);
      fit();
      const seen = localStorage.getItem(SEEN);
      const grown = g.set(plan, seen ?? "");
      setFresh(grown);
      localStorage.setItem(SEEN, new Date().toISOString());
      // Start close on today, where things are growing, then step back. When a lot is new, watch it all fill in instead.
      g.look(grown > 40 ? null : { ...plan.today, r: 3.4 }, true);
      g.start();
      setTimeout(() => { if (!gone) g.look(null); }, 3600);
    }).catch(() => setOff(true));
    matchBar();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[data-vaul-drawer]") && onClose();
    addEventListener("keydown", esc);
    return () => { gone = true; o?.disconnect(); scene.current?.stop(); scene.current = null; removeEventListener("keydown", esc); matchBar(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Someone finishes a goal while you’re looking: it grows right there.
  const first = useRef(plan);
  useEffect(() => { if (plan !== first.current) scene.current?.set(plan, null); }, [plan]);

  const up = (e: React.PointerEvent) => {
    const g = scene.current;
    if (!g) return;
    const p = e.type === "pointerup" ? g.pick(e.nativeEvent) : null;
    g.up(e.nativeEvent);
    if (!p) return;
    setPicked(p); setClose(true);
    setTimeout(() => burst(g.screenOf(p), { count: p.user ? 5 : 14, power: 0.7 }), 60);
  };
  const member = now?.user ? members.find((m) => m.id === now.user) : undefined;
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label="Your garden" data-top className="glow panel fixed inset-0 z-[35] mx-auto max-w-[480px] overflow-hidden" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ type: "spring", bounce: 0.1, duration: 0.5 }}>
      <div ref={box} aria-hidden className="absolute inset-0 touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); scene.current?.down(e.nativeEvent); }} onPointerMove={(e) => scene.current?.move(e.nativeEvent)} onPointerUp={up} onPointerCancel={up} onWheel={(e) => scene.current?.zoom(1 + e.deltaY * 0.001)} />
      <header className="garden-top pointer-events-none relative flex items-start justify-between px-5 pb-12 pt-[calc(env(safe-area-inset-top)+16px)]">
        <div><h1 className="display hero !text-ink">Your garden</h1><p className="mt-1 font-medium">{plural(plan.flowers, "flower")} in {plural(plan.days, "day")}</p></div>
        <button type="button" onClick={onClose} aria-label="Close" className="press pointer-events-auto grid size-11 place-items-center rounded-full bg-white"><X size={19} /></button>
      </header>
      {off && <p className="relative px-5 pt-10 text-center font-medium">This phone can’t show the garden in 3D, but it’s still growing.</p>}
      <div ref={panel} className="absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+16px)]">
        <div className="mb-3 flex justify-center gap-2">
          {close && <button type="button" className="pill press" data-kind="outline" onClick={() => { scene.current?.look(null); setClose(false); setPicked(null); }}>Whole garden</button>}
          {!close && plan.days > 1 && <button type="button" className="pill press" data-kind="outline" onClick={() => { scene.current?.look({ ...plan.today, r: 2.8 }); setClose(true); }}>Today’s patch</button>}
        </div>
        <motion.div key={now?.key ?? "all"} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", bounce: 0.3, duration: 0.5 }} className="rounded-[22px] bg-white p-4" aria-live="polite">
          {now ? (
            <div className="flex items-center gap-3">
              <Flower kind={now.kind} className="size-20 shrink-0" />
              <div className="min-w-0 flex-1">
                <h2 className="display text-xl">{now.kind in RARE ? RARE[now.kind as RareKind] : now.kind === "bigbud" ? "Something rare" : now.kind === "bud" ? `${CORE_LABEL[now.goal!]}, not yet` : CORE_LABEL[now.goal!]}</h2>
                <p className="mt-0.5 text-sm text-soft">{now.kind in RARE ? `Everyone closed ${formatDay(now.day, { weekday: "long", month: "short", day: "numeric" })}` : now.kind === "bigbud" ? "Opens when everyone closes today" : now.kind === "bud" ? `${now.user === me!.id ? "Yours blooms" : `${nameOf(now.user)}’s blooms`} when it’s done` : `${now.user === me!.id ? "Planted by you" : `Planted by ${nameOf(now.user)}`}, ${now.day === today ? "today" : formatDay(now.day, { month: "short", day: "numeric" })}`}</p>
              </div>
              {member && member.id !== me!.id && <button type="button" className="pill press shrink-0" onClick={() => setCheer(member)}>Cheer</button>}
            </div>
          ) : (
            <>
              <h2 className="display text-xl">{!behind.length ? "Something rare bloomed today" : fresh ? `${plural(fresh, "new flower")} since you last looked` : "One rare bloom, waiting"}</h2>
              <p className="mt-0.5 text-sm text-soft">{!behind.length ? "Everyone closed the day. Tap it to see what grew." : `It opens when everyone closes the day. Still to go:`}</p>
              {behind.length > 0 && (
                <ul className="no-bar -mx-4 mt-3 flex gap-1 overflow-x-auto px-3">
                  {behind.map(({ m, left }) => <li key={m.id}><button type="button" disabled={m.id === me!.id} onClick={() => setCheer(m)} aria-label={m.id === me!.id ? `You, ${left} to go` : `Cheer ${m.name}, ${left} to go`} className="press flex w-[66px] flex-col items-center disabled:!opacity-100"><Avatar id={m.id} name={m.name} color={m.color} size={50} /><span className="mt-1 w-full truncate text-center text-[13px] font-semibold">{nameOf(m.id)}</span><span className="text-xs text-soft">{left} left</span></button></li>)}
                </ul>
              )}
              {plan.rares.length > 0 && <div className="mt-3 flex items-center border-t border-line pt-2.5"><span className="shrink-0 pr-2 text-[13px] font-semibold">{plan.rares.length} of 6 rare blooms</span><span className="ml-auto flex min-w-0 max-w-[216px] flex-1">{(Object.keys(RARE) as RareKind[]).map((k) => <Flower key={k} kind={k} className={cx("aspect-square w-1/6 object-contain", !plan.rares.includes(k) && "not-yet")} />)}</span></div>}
            </>
          )}
        </motion.div>
      </div>
      <MemberSheet member={cheer} onClose={() => setCheer(null)} />
    </motion.div>,
    document.body,
  );
}
