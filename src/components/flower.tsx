"use client";

import { useEffect } from "react";
import { CORE, entryOf, type EntryMap } from "@/lib/goals";
import type { Circle, CoreGoal } from "@/lib/types";

/** Everyone's color. a: petals, t: the pale version, d: the flower's center, on: text that sits on a. */
export interface Tone { a: string; t: string; d: string; on: string; name: string }
const INK = "#1d1a1b";
export const COLORS: Record<string, Tone> = {
  pink: { a: "#ee4f86", t: "#fbd9e5", d: "#9c1747", on: INK, name: "Pink" },
  tomato: { a: "#ee5a35", t: "#fddfd5", d: "#94280b", on: INK, name: "Poppy red" },
  gold: { a: "#f4a51c", t: "#fdebc6", d: "#8f5200", on: INK, name: "Marigold" },
  olive: { a: "#17978b", t: "#cfebe7", d: "#0a4f48", on: INK, name: "Teal" },
  forest: { a: "#4db3e6", t: "#d6eefa", d: "#125a80", on: INK, name: "Sky" },
  blue: { a: "#5b80f0", t: "#dfe6fd", d: "#1f3c9c", on: INK, name: "Cornflower" },
  plum: { a: "#9b70e2", t: "#eae0fb", d: "#4f2a94", on: INK, name: "Violet" },
  burgundy: { a: "#a8264a", t: "#f4d5dc", d: "#5a0c22", on: "#fff", name: "Dark rose" },
};
export const colorOf = (c: string) => COLORS[c] ?? COLORS.olive;

/** One number per petal, 0 to 1, in the order of the shared goals. */
export type Petals = [number, number, number, number];
export const FULL: Petals = [1, 1, 1, 1];
export const EMPTY: Petals = [0, 0, 0, 0];
export function petalsOf(entries: EntryMap, user: string, day: string, c: Circle): Petals {
  return CORE.map((g) => {
    const e = entryOf(entries, user, day, g);
    if (e?.done) return 1;
    return g === "water" ? Math.min(0.95, (e?.value ?? 0) / c.water_oz) : 0;
  }) as Petals;
}
/** Just the petal a goal belongs to. */
export const onePetal = (g: CoreGoal, v = 1) => CORE.map((x) => (x === g ? v : 0)) as Petals;

const PETAL = "M50 49.500C43.800 41 23 28.500 20 17C17.500 6.500 29 .5 39.500 1.600C44 2.100 48 3.600 50 6C52 3.600 56 2.100 60.500 1.600C71 .5 82.500 6.500 80 17C77 28.500 56.200 41 50 49.500Z";
const VEINS = "M50 40C50 32 50 26 50 20M46.500 38C42 32 36 25 33 17M53.500 38C58 32 64 25 67 17";

interface Props { petals: Petals; tone: Pick<Tone, "a" | "t" | "d">; size: number | string; empty?: string; detail?: boolean; turn?: number; onPetal?: (i: number) => void; className?: string }

/** The whole app in one drawing: a person is a flower, and each shared goal they finish fills a petal. */
export function Flower({ petals, tone, size, empty = tone.t, detail, turn = 0, onPetal, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={`block shrink-0 overflow-visible ${className ?? ""}`} aria-hidden>
      <g transform={`rotate(${45 + turn} 50 50)`}>
        {petals.map((v, i) => (
          <g key={i} transform={`rotate(${i * 90} 50 50)`} onClick={onPetal && (() => onPetal(i))} className={onPetal && "cursor-pointer"}>
            <path d={PETAL} className="tone" fill={empty} />
            <g className="petal" style={{ transform: `scale(${v <= 0 ? 0 : v < 1 ? 0.34 + v * 0.58 : 1})` }}>
              <path d={PETAL} className="tone" fill={tone.a} />
              {detail && <path d={VEINS} className="tone" fill="none" stroke={tone.d} strokeOpacity=".36" strokeWidth=".8" strokeLinecap="round" />}
            </g>
          </g>
        ))}
      </g>
      <circle cx="50" cy="50" r={detail ? 5.6 : 7} className="tone" fill={tone.d} />
      {detail && Array.from({ length: 9 }, (_, i) => <circle key={i} cx={(50 + 8.6 * Math.cos((i * 2 * Math.PI) / 9)).toFixed(2)} cy={(50 + 8.6 * Math.sin((i * 2 * Math.PI) / 9)).toFixed(2)} r="1.15" className="tone" fill={tone.d} />)}
    </svg>
  );
}

/** A person, wherever a photo would usually go. */
export function Avatar({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  const c = colorOf(color);
  return (
    <span className="relative grid shrink-0 place-items-center font-semibold leading-none" style={{ width: size, height: size, color: c.on, fontSize: size * 0.38 }} aria-hidden>
      <svg width={size} height={size} viewBox="0 0 100 100" className="absolute inset-0"><g transform="rotate(45 50 50)">{[0, 90, 180, 270].map((r) => <path key={r} d={PETAL} className="tone" fill={c.a} transform={`rotate(${r} 50 50)`} />)}</g><circle cx="50" cy="50" r="24" className="tone" fill={c.a} /></svg>
      <span className="relative">{[...name.trim()][0]?.toUpperCase()}</span>
    </span>
  );
}

/** Rows of flowers from back to front, by how many people there are. */
const ROWS = [[], [1], [2], [1, 2], [2, 2], [3, 2], [3, 3], [2, 3, 2], [3, 3, 2], [3, 3, 3], [3, 4, 3], [4, 4, 3], [4, 4, 4]];
export interface Stem { id: string; name: string; tone: Tone; petals: Petals; label: string }

/** The circle as a bunch of flowers, one each. */
export function Bouquet({ people, onPick, picked }: { people: Stem[]; onPick: (id: string) => void; picked?: string }) {
  const n = people.length;
  const rows = ROWS[n] ?? Array.from({ length: Math.ceil(n / 4) }, (_, i) => Math.min(4, n - i * 4));
  const most = Math.max(...rows);
  const width = [0, 50, 33, 30, 23][most], step = [0, 200, 170, 150, 122][most];
  const top = [0, 136, 108, 112, 92][most], height = top + (rows.length - 1) * step + 156;
  let k = 0;
  const spots = rows.flatMap((count, r) => Array.from({ length: count }, (_, i) => {
    const span = most === 4 ? 25 : most === 3 ? 31.500 : 50;
    const x = 50 + (i - (count - 1) / 2) * (count === 2 && most === 3 ? 41 : most === 2 && r > 0 ? 34 : span);
    // The middle of each row stands a little taller, like a real bunch.
    const y = top + r * step + (count > 2 ? Math.abs(i - (count - 1) / 2) * 22 - 14 : (i % 2) * 8);
    return { x, y, ...people[k++] };
  }));
  return (
    <div className="relative w-full" style={{ height }}>
      <svg className="absolute inset-0 size-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
        <g fill="none" stroke="var(--stem)" strokeWidth="5" strokeLinecap="round">{spots.map((s) => <path key={s.id} vectorEffect="non-scaling-stroke" d={`M${s.x} ${s.y}C${s.x} ${s.y + 110} ${50 + (s.x - 50) * 0.28} ${height - 110} ${50 - (s.x - 50) * 0.16} ${height + 20}`} />)}</g>
        <g fill="var(--stem)"><path d={`M51 ${height - 50}C57.600 ${height - 82} 66.700 ${height - 88} 73.300 ${height - 78}C68.700 ${height - 50} 59 ${height - 34} 51 ${height - 50}Z`} /><path d={`M49 ${height - 32}C42.200 ${height - 60} 34 ${height - 62} 27.500 ${height - 50}C32.600 ${height - 24} 41.700 ${height - 18} 49 ${height - 32}Z`} /></g>
      </svg>
      {spots.map((s, i) => (
        <button key={s.id} type="button" onClick={() => onPick(s.id)} aria-label={s.label} aria-pressed={picked === undefined ? undefined : picked === s.id} className="press absolute" style={{ left: `${s.x}%`, top: s.y, width: `${width}%`, maxWidth: width * 4.3, translate: "-50% -50%" }}>
          <span className="absolute inset-x-0 bottom-full mb-1 flex justify-center"><span className={`max-w-full truncate rounded-full px-2 py-0.5 text-[15px] font-semibold leading-tight ${picked === s.id ? "bg-ink text-white" : "bg-leafy"}`}>{s.name}</span></span>
          <Flower petals={s.petals} tone={s.tone} size="100%" detail turn={[-8, 20, 7, 38, 0, 26][i % 6]} className="aspect-square !h-auto" />
        </button>
      ))}
    </div>
  );
}

/** Colors the phone's status bar to match the top of the screen. The newest screen wins. */
const bars: { color: string }[] = [];
const paint = () => document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bars.at(-1)?.color ?? "#ffffff");
export function useBar(color: string, on = true) {
  useEffect(() => {
    if (!on) return;
    const bar = { color };
    bars.push(bar);
    paint();
    return () => { bars.splice(bars.indexOf(bar), 1); paint(); };
  }, [color, on]);
}

const NUMBERS = ["No", "One", "Two", "Three", "Four"];
export const petalsToGo = (done: number) => `${NUMBERS[4 - done]} ${done === 3 ? "petal" : "petals"} to go`;
export const dayOf = (name: string, done: number) => (done === 4 ? `${name} finished the day` : done === 0 ? `${name} hasn’t started yet` : `${name} has ${petalsToGo(done).toLowerCase()}`);
