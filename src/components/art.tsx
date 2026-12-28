import { useId } from "react";
import type { CoreGoal } from "@/lib/types";

/** The app's flower. Five round petals, like five people around a table. */
export function Mark({ size = 32, colors = ["#f3a9de", "#8fb339", "#4fa8dc", "#f07a4f", "#a77bd1"], center = "#07291f" }: { size?: number; colors?: string[]; center?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {colors.map((c, i) => <ellipse key={i} cx="50" cy="25" rx="17" ry="22" fill={c} transform={`rotate(${i * 72} 50 50)`} />)}
      <circle cx="50" cy="50" r="11" fill={center} />
    </svg>
  );
}

/** Small illustrations for the four shared goals. level fills the water bottle, 0 to 1. */
export function GoalArt({ kind, level = 0, size = 44 }: { kind: CoreGoal; level?: number; size?: number }) {
  // Unique per drawing: a shared id breaks when the first copy is on a hidden tab.
  const clip = useId();
  const p = { width: size, height: size, viewBox: "0 0 48 48", "aria-hidden": true } as const;
  if (kind === "eat")
    return (
      <svg {...p}>
        <g transform="rotate(28 24 24)">
          <path d="M24 3c6 0 8.500 7 10.500 13.500C36.500 22 40 25.500 40 32a16 13.500 0 0 1-32 0c0-6.500 3.500-10 5.500-15.500C15.500 10 18 3 24 3Z" fill="#2f4a10" />
          <path d="M24 6c4.500 0 6.200 6 8 11.800C34 23.500 37 26.500 37 32a13 10.800 0 0 1-26 0c0-5.500 3-8.500 5-14.200C17.800 12 19.500 6 24 6Z" fill="#b9cf5a" />
          <path d="M24 10c3 0 4.300 5 5.800 9.300C31.500 24.200 34 27 34 31.500a10 8.500 0 0 1-20 0c0-4.500 2.500-7.300 4.200-12.200C19.700 15 21 10 24 10Z" fill="#eef0a8" />
          <circle cx="24" cy="30.500" r="6.300" fill="#7a4526" />
          <circle cx="22" cy="28.500" r="1.800" fill="#b57a52" />
        </g>
      </svg>
    );
  if (kind === "water") {
    const top = 41 - 27 * Math.min(1, level);
    return (
      <svg {...p}>
        <defs><clipPath id={clip}><path d="M17 12h14c3 1.500 4 4 4 7v19a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V19c0-3 1-5.500 4-7Z" /></clipPath></defs>
        <g clipPath={`url(#${clip})`}>
          <rect x="10" y="10" width="28" height="36" fill="#d5ecf8" />
          <g style={{ transform: `translateY(${top}px)`, transition: "transform 700ms var(--ease)" }}>
            <path d="M6 2c4-3 8-3 12 0s8 3 12 0 8-3 12 0v40H6Z" fill="#56b4e3" />
          </g>
          <rect x="16.500" y="17" width="2.500" height="19" rx="1.250" fill="#fff" opacity=".75" />
        </g>
        <rect x="17" y="3" width="14" height="7" rx="2.500" fill="#1b5f8c" />
      </svg>
    );
  }
  if (kind === "workout")
    return (
      <svg {...p}>
        <g transform="rotate(-32 24 24)">
          <rect x="12" y="21" width="24" height="6" rx="2" fill="#7a2149" />
          <rect x="7.500" y="11" width="8" height="26" rx="3.500" fill="#e85c94" />
          <rect x="32.500" y="11" width="8" height="26" rx="3.500" fill="#e85c94" />
          <rect x="2.500" y="16" width="6" height="16" rx="3" fill="#f7a8c6" />
          <rect x="39.500" y="16" width="6" height="16" rx="3" fill="#f7a8c6" />
        </g>
      </svg>
    );
  return (
    <svg {...p}>
      <rect x="6" y="33" width="35" height="9" rx="2" fill="#8c3b2c" />
      <path d="M11 35h30v5H11z" fill="#fbf3e2" />
      <rect x="9" y="23" width="33" height="9" rx="2" fill="#d98a3d" />
      <path d="M9 25h28v5H9z" fill="#fbf3e2" />
      <g transform="rotate(-7 24 17)">
        <rect x="8" y="12" width="31" height="9" rx="2" fill="#3f6f5d" />
        <path d="M13 14h26v5H13z" fill="#fbf3e2" />
      </g>
      <path d="M29 9.500v9l2.500-2 2.500 1.600V9Z" fill="#d6452f" />
    </svg>
  );
}

/** Petals drifting down when the day closes. */
export function Petals() {
  const colors = ["#f3a9de", "#8fb339", "#4fa8dc", "#f07a4f", "#a77bd1", "#f5c84b"];
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {Array.from({ length: 34 }, (_, i) => (
        <span
          key={i}
          className="petal absolute top-0 block"
          style={{
            left: `${(i * 37) % 100}%`, width: 9 + (i % 4) * 3, height: 14 + (i % 4) * 4, borderRadius: "50% 50% 46% 46% / 62% 62% 38% 38%",
            background: colors[i % colors.length],
            ["--dx" as string]: `${((i * 53) % 120) - 60}px`, ["--r" as string]: `${240 + ((i * 71) % 500)}deg`,
            ["--t" as string]: `${2.2 + ((i * 13) % 14) / 10}s`, ["--d" as string]: `${((i * 17) % 9) / 10}s`,
          }}
        />
      ))}
    </div>
  );
}
