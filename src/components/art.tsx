import type { ReactNode } from "react";
import { useSkin } from "@/lib/skin";
import type { CoreGoal } from "@/lib/types";
import desk from "@/photos/desk.webp";
import eat from "@/photos/eat.webp";
import friends from "@/photos/friends.webp";
import hands from "@/photos/hands.webp";
import matcha from "@/photos/matcha.webp";
import read from "@/photos/read.webp";
import water from "@/photos/water.webp";
import workout from "@/photos/workout.webp";
import { Charm, type CHARMS } from "./charm/kit";
import { Illustration } from "./illustrations";

export const PHOTOS = { desk, eat, friends, hands, matcha, read, water, workout };
/** Each shared goal keeps one color everywhere it appears. */
export const GOAL_COLOR: Record<CoreGoal, string> = { eat: "var(--goal-eat)", water: "var(--goal-water)", workout: "var(--goal-workout)", read: "var(--goal-read)" };
/** Where the subject sits, so tight crops keep it in frame. */
const FOCUS: Record<keyof typeof PHOTOS, string> = { desk: "50% 30%", eat: "72% 50%", friends: "50% 80%", hands: "50% 45%", matcha: "50% 62%", read: "82% 55%", water: "76% 50%", workout: "88% 50%" };

/** The rendered charm that stands in for each photo in the Charm look. */
const PICTURE: Record<keyof typeof PHOTOS, keyof typeof CHARMS> = { eat: "strawberry", water: "drop", workout: "dumbbell", read: "book", hands: "bracelet", friends: "bracelet", desk: "flower", matcha: "podium" };

/** A photo with words on top; the other looks draw a picture instead. dim darkens only the part behind the words, so the photo itself stays bright.
 * frame says how a skin with solid blocks sets the photo: left out, small beside the words, or wide below them. */
export function Photo({ of, dim = 0.6, words = "top", at, frame = "none", top, className = "", children }: { of: keyof typeof PHOTOS; dim?: number; words?: "top" | "bottom" | "all"; at?: string; frame?: "none" | "side" | "wide"; top?: boolean; className?: string; children?: ReactNode }) {
  const skin = useSkin((s) => s.skin);
  const shade = (o: number) => `rgb(30 24 21 / ${(dim * o).toFixed(3)})`;
  return (
    <div data-photo={of} data-top={top || undefined} data-frame={dim > 0 ? frame : undefined} className={`relative isolate overflow-hidden bg-cream-2 ${className}`}>
      {skin === "charm" ? <Charm of={PICTURE[of]} className="drawing absolute inset-0 -z-10 size-full object-contain" />
        : skin !== "original" ? <Illustration of={of} frame={dim > 0 ? frame : undefined} className="drawing absolute inset-0 -z-10 size-full" />
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={PHOTOS[of].src} alt="" draggable={false} className="absolute inset-0 -z-10 size-full object-cover" style={{ objectPosition: at ?? FOCUS[of] }} />}
      {dim > 0 && <span data-shade aria-hidden className="absolute inset-0 -z-10" style={{ background: words === "all" ? shade(1) : `linear-gradient(to ${words === "top" ? "bottom" : "top"}, ${shade(1)}, ${shade(0.92)} 28%, ${shade(0.4)} 62%, ${shade(0.12)})` }} />}
      {children}
    </div>
  );
}

/** The app’s daisy. */
export function Mark({ size = 32, petal = "#fff", center = "#f6d75a" }: { size?: number; petal?: string; center?: string }) {
  if (useSkin((s) => s.skin) === "charm") return <Charm of="aster" className="shrink-0" style={{ width: size, height: size }} />;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="shrink-0" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx="50" cy="24" rx="12.500" ry="21" fill={petal} transform={`rotate(${i * 40} 50 50)`} />)}
      <circle cx="50" cy="50" r="15" fill={center} />
    </svg>
  );
}

/** Loose petals drifting down when the day closes. */
export function Petals() {
  const skin = useSkin((s) => s.skin);
  const colors = ["var(--petal-1)", "var(--petal-2)", "var(--petal-3)"];
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {Array.from({ length: 22 }, (_, i) => (
        <span key={i} className="petal absolute top-0 block" style={{
          left: `${(i * 37) % 100}%`, ...(skin === "charm" ? { width: 30 + (i % 4) * 8, height: 30 + (i % 4) * 8 } : { width: 9 + (i % 4) * 2, height: 15 + (i % 4) * 4, borderRadius: "60% 60% 50% 50% / 75% 75% 35% 35%", background: colors[i % 3] }),
          ["--dx" as string]: `${((i * 53) % 120) - 60}px`, ["--r" as string]: `${240 + ((i * 71) % 500)}deg`,
          ["--t" as string]: `${2.4 + ((i * 13) % 14) / 10}s`, ["--d" as string]: `${((i * 17) % 9) / 10}s`,
        }}>{skin === "charm" && <Charm of={(["flower", "heart", "aster", "star", "bow"] as const)[i % 5]} className="size-full" />}</span>
      ))}
    </div>
  );
}
