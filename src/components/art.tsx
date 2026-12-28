import type { ReactNode } from "react";
import type { CoreGoal } from "@/lib/types";
import desk from "@/photos/desk.webp";
import eat from "@/photos/eat.webp";
import friends from "@/photos/friends.webp";
import hands from "@/photos/hands.webp";
import matcha from "@/photos/matcha.webp";
import read from "@/photos/read.webp";
import water from "@/photos/water.webp";
import workout from "@/photos/workout.webp";

export const PHOTOS = { desk, eat, friends, hands, matcha, read, water, workout };
/** Each shared goal keeps one color everywhere it appears. */
export const GOAL_COLOR: Record<CoreGoal, string> = { eat: "var(--pink)", water: "var(--sky)", workout: "var(--lilac)", read: "var(--butter-2)" };
/** Where the subject sits, so tight crops keep it in frame. */
const FOCUS: Record<keyof typeof PHOTOS, string> = { desk: "50% 30%", eat: "72% 50%", friends: "50% 80%", hands: "50% 45%", matcha: "50% 62%", read: "82% 55%", water: "76% 50%", workout: "88% 50%" };

/** A photo with words on top. dim darkens it where the words are, so the rest stays bright. */
export function Photo({ of, dim = 0.4, words = "top", at, className = "", children }: { of: keyof typeof PHOTOS; dim?: number; words?: "top" | "bottom" | "all"; at?: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`relative isolate overflow-hidden bg-cream-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={PHOTOS[of].src} alt="" draggable={false} className="absolute inset-0 -z-10 size-full object-cover" style={{ objectPosition: at ?? FOCUS[of] }} />
      <span aria-hidden className="absolute inset-0 -z-10" style={{ background: words === "all" ? `rgb(52 38 30 / ${dim})` : `linear-gradient(to ${words === "top" ? "bottom" : "top"}, rgb(52 38 30 / ${dim}) 30%, rgb(52 38 30 / ${dim * 0.25}) 85%)` }} />
      {children}
    </div>
  );
}

export function Star({ size = 20, color = "#fff", className = "", tilt = 0 }: { size?: number; color?: string; className?: string; tilt?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} style={{ rotate: `${tilt}deg` }} aria-hidden>
      <path d="m12 3 2.700 5.900 6.300.800-4.700 4.400 1.300 6.400L12 17.300l-5.600 3.200 1.300-6.400L3 9.700l6.300-.800Z" fill={color} stroke={color} strokeWidth="1.600" strokeLinejoin="round" />
    </svg>
  );
}

/** Star stickers scattered over a photo: [left %, top %, size, color, tilt]. */
export function Stars({ at }: { at: [number, number, number, string, number][] }) {
  return <span aria-hidden className="pointer-events-none absolute inset-0">{at.map(([x, y, s, c, t], i) => <span key={i} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}><Star size={s} color={c} tilt={t} /></span>)}</span>;
}

/** The app’s daisy. */
export function Mark({ size = 32, petal = "#fff", center = "#f6d75a" }: { size?: number; petal?: string; center?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="shrink-0" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx="50" cy="24" rx="12.500" ry="21" fill={petal} transform={`rotate(${i * 40} 50 50)`} />)}
      <circle cx="50" cy="50" r="15" fill={center} />
    </svg>
  );
}

/** Stars drifting down when the day closes. */
export function Petals() {
  const colors = ["#f7b3cf", "#f6df7a", "#a9cdf0", "#cdb8ea", "#b9d59a", "#fff"];
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {Array.from({ length: 34 }, (_, i) => (
        <span key={i} className="petal absolute top-0 block drop-shadow-sm" style={{
          left: `${(i * 37) % 100}%`,
          ["--dx" as string]: `${((i * 53) % 120) - 60}px`, ["--r" as string]: `${240 + ((i * 71) % 500)}deg`,
          ["--t" as string]: `${2.2 + ((i * 13) % 14) / 10}s`, ["--d" as string]: `${((i * 17) % 9) / 10}s`,
        }}><Star size={14 + (i % 4) * 6} color={colors[i % colors.length]} /></span>
      ))}
    </div>
  );
}
