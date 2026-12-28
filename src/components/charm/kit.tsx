"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import aster from "@/charms/aster.webp";
import book from "@/charms/book.webp";
import bookPearl from "@/charms/book-pearl.webp";
import bow from "@/charms/bow.webp";
import bracelet from "@/charms/bracelet.webp";
import bubble from "@/charms/bubble.webp";
import calendar from "@/charms/calendar.webp";
import cherry from "@/charms/cherry.webp";
import drop from "@/charms/drop.webp";
import dropPearl from "@/charms/drop-pearl.webp";
import dumbbell from "@/charms/dumbbell.webp";
import dumbbellPearl from "@/charms/dumbbell-pearl.webp";
import flower from "@/charms/flower.webp";
import heart from "@/charms/heart.webp";
import letters from "@/charms/letters.webp";
import podium from "@/charms/podium.webp";
import spacers from "@/charms/spacers.webp";
import star from "@/charms/star.webp";
import strawberry from "@/charms/strawberry.webp";
import strawberryPearl from "@/charms/strawberry-pearl.webp";
import { CORE } from "@/lib/goals";
import type { CoreGoal } from "@/lib/types";

/** Everything here was modeled and rendered in Blender. The scripts are in /blender. */
export const CHARMS = { aster, book, bow, bracelet, bubble, calendar, cherry, drop, dumbbell, flower, heart, podium, star, strawberry };
export const GOAL_CHARM: Record<CoreGoal, keyof typeof CHARMS> = { eat: "strawberry", water: "drop", workout: "dumbbell", read: "book" };
const PEARL = { eat: strawberryPearl, water: dropPearl, workout: dumbbellPearl, read: bookPearl };

export function Charm({ of, className, style }: { of: keyof typeof CHARMS; className?: string; style?: CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={CHARMS[of].src} alt="" draggable={false} className={className} style={style} />;
}

/** A shared goal’s charm: pearl until it’s done, then it takes its color. */
export function GoalCharm({ goal, done, className = "" }: { goal: CoreGoal; done: boolean; className?: string }) {
  return (
    <span className={`relative block aspect-square ${className}`}>
      {/* eslint-disable @next/next/no-img-element */}
      <img src={PEARL[goal].src} alt="" draggable={false} className="absolute inset-0 size-full transition-opacity duration-500" style={{ opacity: done ? 0 : 1 }} />
      <img src={CHARMS[GOAL_CHARM[goal]].src} alt="" draggable={false} className="charm-in absolute inset-0 size-full" data-on={done || undefined} />
      {/* eslint-enable @next/next/no-img-element */}
    </span>
  );
}

/** One line of the wide yellow lettering, sized to run edge to edge. */
export function Big({ children, max = 170, className = "" }: { children: ReactNode; max?: number; className?: string }) {
  const box = useRef<HTMLSpanElement>(null), line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      if (!box.current?.clientWidth || !line.current) return;
      line.current.style.fontSize = "100px";
      line.current.style.fontSize = `${Math.min(max, (box.current.clientWidth / line.current.offsetWidth) * 100)}px`;
    };
    fit();
    void document.fonts.ready.then(fit);
    const o = new ResizeObserver(fit);
    o.observe(box.current!);
    return () => o.disconnect();
  }, [children, max]);
  return <span ref={box} aria-hidden className={`big block ${className}`}><span ref={line} className="inline-flex whitespace-nowrap">{children}</span></span>;
}
export const Asterisk = () => <Charm of="aster" className="mt-[0.02em] size-[0.42em] max-w-none shrink-0" />;

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.!";
const BLANK = 41, HEART = 42;
const SPACER = { pink: 0, lilac: 1, sky: 2, yellow: 3, pearl: 4, flower: 5, heart: 6 } as const;
type Spacer = keyof typeof SPACER;
const WIDTH: Record<Spacer, number> = { pink: 0.46, lilac: 0.46, sky: 0.46, yellow: 0.46, pearl: 0.72, flower: 0.9, heart: 0.86 };
type Bead = { letter: string } | { spacer: Spacer };

/** The beads for a word. Letters outside A to Z go on a blank bead, so every name can be spelled. */
const spell = (word: string): Bead[] => [...new Intl.Segmenter().segment(word.normalize("NFC"))].map(({ segment: c }) => (c === " " ? { spacer: "heart" } : { letter: c === "’" ? "'" : c.toLocaleUpperCase() }));
/** Splits a name into short lines, keeping whole words. */
export const lines = (name: string) => name.trim().split(/\s+/).reduce<string[]>((l, w) => (l.length && l[l.length - 1].length + w.length < 8 ? [...l.slice(0, -1), `${l[l.length - 1]} ${w}`] : [...l, w]), []);
const width = (b: Bead) => ("letter" in b ? 0.92 : WIDTH[b.spacer]);

/** One bead. Its size comes from --b, the width of a letter bead. */
function BeadImage({ bead, style }: { bead: Bead; style?: CSSProperties }) {
  if ("spacer" in bead) return <i className="bead" style={{ ...style, backgroundImage: `url(${spacers.src})`, backgroundSize: "800% 100%", backgroundPosition: `${(SPACER[bead.spacer] / 7) * 100}% 0` }} />;
  const at = LETTERS.indexOf(bead.letter), emoji = /\p{Extended_Pictographic}/u.test(bead.letter), i = at >= 0 ? at : bead.letter === "❤️" ? HEART : BLANK;
  return (
    <i className="bead" style={{ ...style, backgroundImage: `url(${letters.src})`, backgroundSize: "700% 700%", backgroundPosition: `${((i % 7) / 6) * 100}% ${(Math.floor(i / 7) / 6) * 100}%` }}>
      {i === BLANK && <b className={emoji ? "emoji" : ""}>{bead.letter}</b>}
    </i>
  );
}

const SIDE: Spacer[] = ["pearl", "pink", "lilac", "flower", "sky", "pink", "pearl", "yellow", "lilac", "heart", "sky", "pink", "pearl", "lilac", "yellow", "flower"];

/** A word on a friendship bracelet that drapes from one edge to the other. Units are percent of the container’s width. */
export function Drape({ word, sag = 9, size = 11.5, shift = 0, children }: { word: string; sag?: number; size?: number; shift?: number; children?: (y: (x: number) => number) => ReactNode }) {
  const mid = spell(word), units = mid.reduce((n, m) => n + width(m), 0), b = Math.min(size, 74 / Math.max(1, units)), s = Math.min(size, 10);
  const y = (x: number) => sag * (1 - ((x - 50) / 50) ** 2) + s / 2;
  const at: { bead: Bead; x: number; b: number }[] = [];
  let x = 50 - (units * b) / 2;
  const from = x;
  for (const bead of mid) { at.push({ bead, x: x + (width(bead) / 2) * b, b }); x += width(bead) * b; }
  for (const side of [-1, 1]) {
    let edge = side < 0 ? from : x;
    for (let i = shift; edge > -6 && edge < 106; i++) {
      const spacer = SIDE[i % SIDE.length], w = WIDTH[spacer] * s;
      at.push({ bead: { spacer }, x: edge + (side * w) / 2, b: s });
      edge += side * w;
    }
  }
  return (
    <span aria-hidden className="drape relative block w-full" style={{ height: `${sag + s + 1}cqw` }}>
      <svg viewBox={`0 0 100 ${sag + s + 1}`} className="absolute inset-0 size-full overflow-visible"><path d={`M-2 ${y(-2)} Q50 ${sag * 2 + s / 2 + 0.7} 102 ${y(102)}`} fill="none" stroke="#fff" strokeWidth="0.700" /></svg>
      {children?.(y)}
      {at.map(({ bead, x, b }, i) => <BeadImage key={i} bead={bead} style={{ ["--b" as string]: `${b}cqw`, position: "absolute", left: `${x}cqw`, top: `${y(x)}cqw`, transform: `translate(-50%, -50%) rotate(${(Math.atan((-2 * sag * (x - 50)) / 2500) * 180) / Math.PI}deg)` }} />)}
    </span>
  );
}

/** A straight strand: a name, then the day’s four charms on the same cord. */
export function Strand({ word, goals }: { word: string; goals?: (g: CoreGoal) => boolean }) {
  const beads: Bead[] = [{ spacer: "pink" }, { spacer: "lilac" }, ...spell(word), { spacer: "sky" }, { spacer: "yellow" }];
  const units = beads.reduce((n, b) => n + width(b), 0) + (goals ? 4 * 1.12 : 0);
  return (
    <span aria-hidden className="block [container-type:inline-size]">
      <span className="strand" style={{ ["--b" as string]: `min(40px, ${(100 / units).toFixed(3)}cqw)` }}>
        {beads.map((b, i) => <BeadImage key={i} bead={b} style={{ marginInline: `calc(var(--b) * ${(width(b) - 1) / 2})` }} />)}
        {goals && CORE.map((g) => <GoalCharm key={g} goal={g} done={goals(g)} className="w-[calc(var(--b)*1.12)] shrink-0" />)}
      </span>
    </span>
  );
}

/** A day as a flower that fills with color, a quarter for each goal. */
export function DayFlower({ day, done, off }: { day: string; done: number; off?: boolean }) {
  return (
    <span className="relative grid aspect-square w-full place-items-center">
      {!off && <><i className="day-flower" /><i className="day-flower full" style={{ clipPath: `inset(${100 - done * 25}% -10% -10%)` }} /></>}
      <span className={`relative text-[14px] tabular-nums ${off ? "text-soft" : "font-semibold text-ink"}`}>{Number(day.slice(8))}</span>
    </span>
  );
}

/** The yellow strip of news. Repeated until it fills the width, then doubled so the loop has no seam. */
export function Strip({ news }: { news: string[] }) {
  if (!news.length) return null;
  const line = Array.from({ length: Math.ceil(6 / news.length) }, () => news).flat();
  return (
    <div className="ticker" aria-hidden style={{ ["--run" as string]: `${line.length * 5}s` }}>
      <div>{[...line, ...line].map((t, i) => <span key={i}><svg width="13" height="13" viewBox="-13 -13 26 26" fill="currentColor">{[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cy="-7.500" rx="3.300" ry="5.500" transform={`rotate(${r})`} />)}</svg>{t}</span>)}</div>
    </div>
  );
}
