import type { ReactNode } from "react";

/** The drawings Bloomy uses in place of photos: flat cut-paper shapes in its own colors. */
const C = { ink: "#2b0a52", violet: "#7f2fe0", purple: "#b06aff", lemon: "#fffa70", yellow: "#fbea2f", green: "#5fae2b", leaf: "#92d450", sky: "#8fcbff", blue: "#3f8ff0", orange: "#ffa63d", coral: "#ff6f61", pink: "#ff9ed2", cream: "#fffeee" };

const PETALS = [[4, 20, 25], [75, 19, 24], [148, 21, 25], [219, 19, 25], [291, 20, 24]];
/** r is half the flower's width. With a face, it is somebody. */
function Flower({ x, y, r, fill, center = C.lemon, face, turn = 0 }: { x: number; y: number; r: number; fill: string; center?: string; face?: boolean; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${r / 48})`}>
      {PETALS.map(([a, rx, ry]) => <ellipse key={a} cy="-24" rx={rx} ry={ry} fill={fill} transform={`rotate(${a})`} />)}
      <circle r={face ? 20 : 13} fill={center} />
      {face && (
        <g fill="none" stroke={C.ink} strokeWidth="3.200" strokeLinecap="round">
          <path d="M-7.500 -5.500v3M7.500 -5.500v3" strokeWidth="4.200" />
          <path d="M-8 4.500Q0 13.500 8 4.500" />
        </g>
      )}
    </g>
  );
}
const Leaf = ({ x, y, turn, s = 1, fill = C.green }: { x: number; y: number; turn: number; s?: number; fill?: string }) => <path d="M0 0C5 -9 17 -10 24 -2C17 7 6 8 0 0Z" fill={fill} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} />;
const Ticks = ({ d, color = C.ink }: { d: string; color?: string }) => <path d={d} fill="none" stroke={color} strokeWidth="3.200" strokeLinecap="round" />;

/** Each sits in the middle 90 of a 120 by 90 picture, so it survives being cropped square. */
const DRAWINGS: Record<string, { ground?: string; art: ReactNode }> = {
  eat: { ground: "#ddf3bd", art: <>
    <path d="M82 40L97 15" stroke={C.orange} strokeWidth="5" strokeLinecap="round" />
    <ellipse cx="98.500" cy="13" rx="5.500" ry="7.500" fill={C.orange} transform="rotate(31 98.500 13)" />
    <circle cx="42" cy="34" r="13" fill={C.orange} /><circle cx="42" cy="34" r="9.500" fill={C.lemon} /><path d="M42 25v18M33 34h18M35.600 27.600l12.800 12.800M48.400 27.600L35.600 40.400" stroke={C.orange} strokeWidth="1.800" />
    <path d="M56 21C64 14 79 18 78 29C77 41 67 49 63 48C58 46 49 29 56 21Z" fill={C.coral} />
    <path d="M55 23Q56 13 65 14Q74 11 79 23Q72 19 69 25Q63 18 55 23Z" fill={C.green} />
    <path d="M60 28v2M73 28v2M66.500 32v2M61 36v2" stroke={C.lemon} strokeWidth="2" strokeLinecap="round" />
    <circle cx="82" cy="40" r="6.500" fill={C.blue} /><circle cx="51" cy="42" r="6.500" fill={C.blue} /><circle cx="72" cy="44" r="6" fill={C.blue} />
    <path d="M26 44Q60 40 94 44C95 65 80 79 60 79C40 79 25 65 26 44Z" fill={C.violet} />
    <path d="M34 53Q37 65 46 70" fill="none" stroke={C.purple} strokeWidth="4" strokeLinecap="round" />
    <Flower x={66} y={61} r={9} fill={C.lemon} center={C.orange} />
  </> },
  water: { ground: "#d3eaff", art: <>
    <g transform="rotate(8 60 46)">
      <path d="M50 20C50 5 70 5 70 20" fill="none" stroke={C.violet} strokeWidth="5" strokeLinecap="round" />
      <path d="M43 30H77Q80 52 77 79Q76 85 60 85Q44 85 43 79Q40 52 43 30Z" fill={C.blue} />
      <path d="M41.500 48Q51 43 60 48T78.500 48Q79 64 77 79Q76 85 60 85Q44 85 43 79Q41 64 41.500 48Z" fill="#2f6fdc" />
      <path d="M43 19Q60 16 77 19Q80 20 80 25Q80 31 77 32Q60 34 43 32Q40 31 40 25Q40 20 43 19Z" fill={C.violet} />
      <path d="M49 39V47" stroke={C.cream} strokeWidth="4" strokeLinecap="round" />
      <Flower x={60} y={64} r={13} fill={C.lemon} center={C.orange} />
    </g>
    <path d="M27 34C33 42 34 46 31 50C28 54 21 53 20 48C19 44 23 40 27 34Z" fill={C.blue} />
    <path d="M97 53C102 60 103 63 100 66C97 69 92 68 91 64C91 60 94 58 97 53Z" fill={C.blue} />
  </> },
  workout: { ground: "#ffe0b3", art: <>
    <g transform="rotate(-24 60 47)">
      <path d="M22 47H98" stroke={C.ink} strokeWidth="8" strokeLinecap="round" />
      <rect x="27" y="31" width="11" height="32" rx="5" fill={C.orange} /><rect x="82" y="31" width="11" height="32" rx="5" fill={C.orange} />
      <rect x="35" y="23" width="14" height="48" rx="6.500" fill={C.violet} /><rect x="71" y="23" width="14" height="48" rx="6.500" fill={C.violet} />
      <path d="M40 31v13M76 31v13" stroke={C.purple} strokeWidth="3.500" strokeLinecap="round" />
    </g>
    <Ticks color={C.coral} d="M31 27L26 20M41 21L40 13M23 36L15 33" />
    <Flower x={89} y={71} r={11} fill={C.coral} />
  </> },
  read: { ground: "#e7d6ff", art: <>
    <path d="M60 49C61 36 56 30 60 21" fill="none" stroke={C.green} strokeWidth="4.500" strokeLinecap="round" />
    <Leaf x={60} y={39} turn={-28} s={0.85} /><Leaf x={59} y={43} turn={208} s={0.75} />
    <path d="M17 41Q39 32 60 43Q81 32 103 41L104 75Q81 69 60 80Q39 69 16 75Z" fill={C.violet} />
    <path d="M23 37Q43 31 60 43V74Q43 62 23 68Z" fill={C.cream} /><path d="M97 37Q77 31 60 43V74Q77 62 97 68Z" fill="#fff4c2" />
    <path d="M31 46Q42 44 51 49M31 54Q42 52 51 57M69 49Q78 44 89 46M69 57Q78 52 89 54" fill="none" stroke={C.purple} strokeWidth="3" strokeLinecap="round" />
    <path d="M81 64L82 82L87 77L92 81L91 65Z" fill={C.coral} />
    <Flower x={60} y={18} r={15} fill={C.orange} />
  </> },
  hands: { art: <>
    <Ticks color={C.violet} d="M60 14V5M49 17L44 9M71 17L76 9" />
    {[{ at: "translate(39 50) rotate(13)", drink: C.green, foam: C.leaf }, { at: "translate(81 50) rotate(-13)", drink: C.orange, foam: "#ffc677" }].map((g) => (
      <g key={g.at} transform={g.at}>
        <path d="M-18 -24Q0 -27 18 -24L14 28Q13 33 0 33Q-13 33 -14 28Z" fill={C.cream} />
        <path d="M-15.500 -11Q-6 -15 0 -11T15.500 -11L12.500 26Q12 30 0 30Q-12 30 -12.500 26Z" fill={g.drink} />
        <path d="M-15.500 -11Q-6 -15 0 -11T15.500 -11L15 -4Q6 0 0 -4T-15 -4Z" fill={g.foam} />
        <rect x="-8" y="3" width="9" height="9" rx="2.500" fill={C.cream} opacity=".6" transform="rotate(-14 -4 7)" /><rect x="1" y="13" width="8" height="8" rx="2.500" fill={C.cream} opacity=".6" transform="rotate(12 5 17)" />
      </g>
    ))}
    <Flower x={24} y={76} r={11} fill={C.purple} /><Flower x={97} y={77} r={9} fill={C.coral} />
  </> },
  desk: { art: <>
    <path d="M58 60C56 46 45 42 38 33M60 60C61 45 60 36 61 24M62 60C65 48 76 45 83 37" fill="none" stroke="#2f6d14" strokeWidth="4.500" strokeLinecap="round" />
    <Leaf x={60} y={50} turn={-18} fill="#2f6d14" s={0.8} /><Leaf x={59} y={53} turn={200} fill="#2f6d14" s={0.8} />
    <Flower x={35} y={30} r={16} fill={C.lemon} center={C.orange} turn={-14} /><Flower x={86} y={33} r={16} fill={C.cream} center={C.orange} turn={14} />
    <Flower x={61} y={20} r={19} fill={C.violet} face />
    <path d="M38 57Q60 53 82 57L81 66Q60 69 39 66Z" fill={C.coral} /><path d="M42 66Q60 69 78 66L73 85Q60 88 47 85Z" fill="#f2574a" />
  </> },
  friends: { art: <>
    <Flower x={40} y={27} r={24} fill={C.orange} face turn={-10} /><Flower x={82} y={28} r={23} fill={C.sky} face turn={9} />
    <Flower x={82} y={65} r={24} fill={C.pink} face turn={-6} /><Flower x={40} y={65} r={24} fill={C.yellow} center={C.cream} face turn={8} />
  </> },
};

/** The first screen and the recap open on the app's name, with two smiling flowers for its Os. */
const BLOOM = <>
  <g fill="none" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round">
    <path d="M34 24Q27 80 36 140M34 24C84 8 112 44 84 68C72 78 54 78 38 79C96 72 124 108 90 132C74 144 52 142 36 140" stroke={C.violet} />
    <path d="M150 22Q143 80 151 136Q178 141 204 131" stroke={C.green} />
    <path d="M150 294Q154 236 160 182Q180 222 199 246Q216 218 240 180Q243 240 253 292" stroke={C.violet} />
  </g>
  <Flower x={283} y={78} r={78} fill={C.orange} center={C.cream} face turn={-8} />
  <Flower x={67} y={236} r={74} fill={C.pink} center={C.cream} face turn={8} />
  <Flower x={312} y={258} r={42} fill={C.sky} center={C.yellow} />
</>;

export function Illustration({ of, frame, className }: { of: string; frame?: "none" | "side" | "wide"; className?: string }) {
  const { ground, art } = DRAWINGS[of] ?? {};
  if (!art || frame === "none") return null;
  if (frame === "wide") return <svg viewBox="-10 -4 374 326" className={className} aria-hidden>{BLOOM}</svg>;
  return (
    <svg viewBox={frame ? "15 0 90 90" : "0 0 120 90"} preserveAspectRatio={frame ? "xMidYMid" : "xMidYMid slice"} className={className} aria-hidden>
      {!frame && <rect width="120" height="90" fill={ground} />}
      <g transform={frame ? undefined : "translate(60 45) scale(.86) translate(-60 -45)"}>{art}</g>
    </svg>
  );
}
