"use client";

import { motion, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import bookSpin from "@/charms/spin/book.webp";
import camera from "@/charms/spin/camera.webp";
import drop from "@/charms/spin/drop.webp";
import dumbbell from "@/charms/spin/dumbbell.webp";
import heart from "@/charms/spin/heart.webp";
import star from "@/charms/spin/star.webp";
import strawberry from "@/charms/spin/strawberry.webp";
import { CHARMS } from "./kit";

const SHEET = { book: bookSpin, camera, drop, dumbbell, heart, star, strawberry };
export type Spins = keyof typeof SHEET;
const N = 36;
export interface SpinHandle { spin(turns?: number): void; el: HTMLElement | null }

/** A charm on a turntable. Drag or flick it and it turns, then settles facing front. */
export function Spin({ of, className = "", ref }: { of: Spins; className?: string; ref?: Ref<SpinHandle> }) {
  const box = useRef<HTMLSpanElement>(null), still = useRef<HTMLImageElement>(null), sheet = useRef<HTMLSpanElement>(null);
  const s = useRef({ pos: 0, raf: 0, ready: false, x: 0, last: 0, at: 0, v: 0, held: false, moved: false });
  const reduced = useReducedMotion();

  const show = (pos: number) => {
    s.current.pos = pos;
    const f = ((Math.round(pos) % N) + N) % N, rest = f === 0 || !s.current.ready;
    if (!still.current || !sheet.current) return;
    still.current.style.opacity = rest ? "1" : "0";
    sheet.current.style.opacity = rest ? "0" : "1";
    sheet.current.style.backgroundPosition = `${((f % 6) / 5) * 100}% ${(Math.floor(f / 6) / 5) * 100}%`;
  };
  /** Turns to a position, slowing as it gets there. */
  const go = (to: number, ms: number) => {
    cancelAnimationFrame(s.current.raf);
    const from = s.current.pos, t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      show(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) s.current.raf = requestAnimationFrame(step); else show(0);
    };
    s.current.raf = requestAnimationFrame(step);
  };
  // The turntable is a bigger picture, so it loads once the page is quiet.
  useEffect(() => {
    if (reduced) return;
    const me = s.current, img = new Image();
    const t = setTimeout(() => { img.src = SHEET[of].src; img.decode().then(() => { me.ready = true; }, () => {}); }, 700);
    return () => { clearTimeout(t); cancelAnimationFrame(me.raf); };
  }, [of, reduced]);
  useImperativeHandle(ref, () => ({ spin: (turns = 1) => { if (!reduced) go(turns * N, 700 + turns * 350); }, get el() { return box.current; } }));

  return (
    <span ref={box} className={`relative block aspect-square touch-pan-y ${className}`}
      onPointerDown={(e) => { if (reduced) return; cancelAnimationFrame(s.current.raf); Object.assign(s.current, { x: e.clientX, last: e.clientX, at: e.timeStamp, v: 0, held: true, moved: false }); }}
      onPointerMove={(e) => {
        const c = s.current;
        if (!c.held) return;
        if (!c.moved && Math.abs(e.clientX - c.x) < 7) return;
        if (!c.moved) { c.moved = true; c.last = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }
        const d = ((e.clientX - c.last) / e.currentTarget.clientWidth) * 20;
        c.v = d / Math.max(1, e.timeStamp - c.at) * 0.6 + c.v * 0.4; c.last = e.clientX; c.at = e.timeStamp;
        show(c.pos + d);
      }}
      onPointerUp={() => { const c = s.current; c.held = false; if (c.moved) go(Math.round((c.pos + c.v * 520) / N) * N, 500 + Math.min(1400, Math.abs(c.v) * 2600)); }}
      onPointerCancel={() => { const c = s.current; c.held = false; if (c.pos) go(Math.round(c.pos / N) * N, 500); }}
      onClickCapture={(e) => { if (s.current.moved) { e.preventDefault(); e.stopPropagation(); s.current.moved = false; } }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={still} src={CHARMS[of].src} alt="" draggable={false} className="absolute inset-0 size-full" />
      <span ref={sheet} className="absolute inset-0 opacity-0" style={{ backgroundImage: `url(${SHEET[of].src})`, backgroundSize: "600% 600%" }} />
    </span>
  );
}

/** Something hanging from a cord. Scrolling the page sets it swinging, and it can be pulled aside and let go. */
export function Hang({ children, weight = 1, onTap }: { children: ReactNode; weight?: number; onTap: () => void }) {
  const turn = useSpring(0, { stiffness: 70 / weight, damping: 2.6, mass: 1 });
  const el = useRef<HTMLDivElement>(null), pulled = useRef(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    const page = el.current?.closest(".scroll-area");
    if (!page || reduced) return;
    let last = page.scrollTop, t: ReturnType<typeof setTimeout>;
    const f = () => {
      const v = page.scrollTop - last;
      last = page.scrollTop;
      if (last > 400) return;
      turn.set(Math.max(-22, Math.min(22, v * 1.1 * (weight > 1 ? -1 : 1))));
      clearTimeout(t);
      t = setTimeout(() => turn.set(0), 60);
    };
    page.addEventListener("scroll", f, { passive: true });
    return () => { page.removeEventListener("scroll", f); clearTimeout(t); };
  }, [turn, weight, reduced]);
  return (
    <motion.div ref={el} style={{ rotate: turn, transformOrigin: "50% 0", touchAction: "pan-y" }} tabIndex={-1} onPointerDown={() => { pulled.current = false; }} onTap={() => { if (!pulled.current) onTap(); }}
      onPan={(_, i) => { pulled.current = true; turn.set(Math.max(-50, Math.min(50, (Math.atan2(-i.offset.x, 90) * 180) / Math.PI))); }} onPanEnd={() => turn.set(0)}>{children}</motion.div>
  );
}

/** Water that rises to a level, from 0 to 1, with a moving surface. */
export function Liquid({ level }: { level: number }) {
  return (
    <span aria-hidden className="liquid" style={{ transform: `translateY(${100 - Math.min(1, level) * 86 - (level > 0 ? 4 : 0)}%)` }}>
      {[0, 1].map((i) => <svg key={i} viewBox="0 0 400 24" preserveAspectRatio="none"><path d="M0 12 Q25 0 50 12 T100 12 T150 12 T200 12 T250 12 T300 12 T350 12 T400 12 V24 H0Z" fill="currentColor" /></svg>)}
      <i />
    </span>
  );
}
