"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Award } from "@/lib/awards";
import { useApp } from "@/lib/store";
import { burst } from "../charm/fx";
import { Strand } from "../charm/kit";
import { AwardCharm, openCharms, pictureOf, useMyCharms } from "../charms";
import { cx } from "../ui";
import type { BraceletScene } from "./scene";

/** The bracelet itself. Drag or flick to turn it. */
export function Bracelet({ name, charms, active = true, paper = "--paper", className, onStop, handle }: { name: string; charms: Award[]; active?: boolean; paper?: string; className?: string; onStop?: (i: number) => void; handle?: React.RefObject<BraceletScene | null> }) {
  const box = useRef<HTMLDivElement>(null), scene = useRef<BraceletScene | null>(null), seen = useRef(false);
  const [ready, setReady] = useState(false), [off, setOff] = useState(false), [again, setAgain] = useState(0);
  const ids = charms.map((c) => c.id).join();
  const latest = useRef({ name, charms, active, onStop });
  useEffect(() => { latest.current = { name, charms, active, onStop }; });

  const fill = (s: BraceletScene) => s.set(latest.current.name, latest.current.charms.map((c) => ({ id: c.id, src: pictureOf(c.id) })), paper.startsWith("--") ? getComputedStyle(document.documentElement).getPropertyValue(paper).trim() || "#fff" : paper);
  useEffect(() => {
    const el = box.current!;
    let gone = false, sizes: ResizeObserver | undefined, view: IntersectionObserver | undefined;
    // The 3D part and the lettering are fetched first, so beads never appear blank.
    void Promise.all([import("./scene"), document.fonts.load('800 80px "Archivo Variable"').catch(() => {})]).then(([m]) => {
      if (gone) return;
      const s = new m.BraceletScene((i) => latest.current.onStop?.(i), () => setAgain((n) => n + 1));
      scene.current = s;
      if (handle) handle.current = s;
      s.canvas.className = "absolute inset-0 size-full";
      el.append(s.canvas);
      fill(s);
      sizes = new ResizeObserver(() => el.clientWidth && s.size(el.clientWidth, el.clientHeight));
      sizes.observe(el);
      view = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; s.show(e.isIntersecting && latest.current.active); });
      view.observe(el);
      setReady(true);
    }).catch(() => setOff(true));
    return () => { gone = true; sizes?.disconnect(); view?.disconnect(); scene.current?.end(); scene.current = null; if (handle) handle.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [again]);
  useEffect(() => { if (scene.current) fill(scene.current); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [name, ids]);
  useEffect(() => { scene.current?.show(active && seen.current); }, [active]);

  const up = (e: React.PointerEvent) => { if (scene.current?.up(e.nativeEvent)) burst({ x: e.clientX, y: e.clientY }, { count: 10, power: 0.8 }); };
  if (off) return <div className="overflow-hidden px-4 py-6 [container-type:inline-size]"><Strand word={name} size={9} max={92} /><div className="mt-4 flex flex-wrap">{charms.map((c) => <AwardCharm key={c.id} id={c.id} className="w-1/5" />)}</div></div>;
  return (
    <div ref={box} aria-hidden className={cx("relative touch-pan-y select-none cursor-grab transition-opacity duration-500 active:cursor-grabbing", ready ? "opacity-100" : "opacity-0", className)}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); scene.current?.down(e.nativeEvent); }} onPointerMove={(e) => scene.current?.move(e.nativeEvent)} onPointerUp={up} onPointerCancel={up} />
  );
}

/** Circle screen: the bracelet you were given for joining, with everything you’ve earned on it. */
export function BraceletSection({ active }: { active: boolean }) {
  const name = useApp((s) => s.circle!.name);
  const { all, have, saved } = useMyCharms();
  // In the order they were earned, so turning it tells the story.
  const mine = all.filter((a) => have.has(a.id)).sort((a, b) => (saved.get(a.id) ?? "9").localeCompare(saved.get(b.id) ?? "9"));
  const [stop, setStop] = useState(0);
  const scene = useRef<BraceletScene | null>(null);
  const on = stop ? mine[stop - 1] : undefined;
  const arrow = "press grid size-11 shrink-0 place-items-center rounded-full bg-cream";
  return (
    <section className="pt-10" aria-label="Your bracelet">
      <div className="flex items-end justify-between gap-3 px-4"><h2 className="display title">Your bracelet</h2>{mine.length > 0 && <button type="button" className="pill press" onClick={openCharms}>All charms</button>}</div>
      <Bracelet name={name} charms={mine} active={active} onStop={setStop} handle={scene} className="mt-1 h-[clamp(250px,72vw,320px)]" />
      <div className="flex items-center gap-3 px-4">
        <button type="button" aria-label="Previous charm" disabled={!mine.length} onClick={() => scene.current?.go(stop - 1)} className={arrow}><ChevronLeft size={20} /></button>
        <div className="min-h-12 min-w-0 flex-1 text-center" aria-live="polite"><p className="truncate font-semibold">{on ? on.title : name}</p><p className="text-balance text-sm text-soft">{on ? on.how : mine.length ? `${mine.length} ${mine.length === 1 ? "charm" : "charms"} on it. Give it a spin.` : "Every charm you earn hangs here."}</p></div>
        <button type="button" aria-label="Next charm" disabled={!mine.length} onClick={() => scene.current?.go(stop + 1)} className={arrow}><ChevronRight size={20} /></button>
      </div>
    </section>
  );
}
