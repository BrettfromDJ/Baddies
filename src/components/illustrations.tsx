import type { ReactNode } from "react";
import { useSkin } from "@/lib/skin";

/** The drawings every look but the original uses in place of photos: flat cut-paper shapes.
 * Colors come from each skin's --d-* variables; flowers and the opening scene are drawn differently per skin. */
const NAMES = ["ink", "main", "tint", "lemon", "yellow", "green", "leaf", "stem", "sky", "blue", "deep", "orange", "peach", "coral", "clay", "pink", "cream", "page"] as const;
const C = Object.fromEntries(NAMES.map((n) => [n, `var(--d-${n})`])) as Record<(typeof NAMES)[number], string>;

/** Petals as [turn, half width, half height, distance out]. */
const PETALS: Record<string, number[][]> = {
  bloomy: [[4, 20, 25, 24], [75, 19, 24, 24], [148, 21, 25, 24], [219, 19, 25, 24], [291, 20, 24, 24]],
  groovy: [0, 72, 144, 216, 288].map((a) => [a, 22, 22, 26]),
  boutique: Array.from({ length: 10 }, (_, i) => [i * 36, 9.5, 17, 31]),
};
/** r is half the flower's width. With a face, it is somebody. */
function Flower({ x, y, r, fill, center = C.lemon, face, turn = 0 }: { x: number; y: number; r: number; fill: string; center?: string; face?: boolean; turn?: number }) {
  const skin = useSkin((s) => s.skin);
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${r / 48})`}>
      {skin !== "bloomy" && <circle r="24" fill={fill} />}
      {(PETALS[skin] ?? PETALS.bloomy).map(([a, rx, ry, out]) => <ellipse key={a} cy={-out} rx={rx} ry={ry} fill={fill} transform={`rotate(${a})`} />)}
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
  eat: { ground: "var(--d-eat)", art: <>
    <path d="M82 40L97 15" stroke={C.orange} strokeWidth="5" strokeLinecap="round" />
    <ellipse cx="98.500" cy="13" rx="5.500" ry="7.500" fill={C.orange} transform="rotate(31 98.500 13)" />
    <circle cx="42" cy="34" r="13" fill={C.orange} /><circle cx="42" cy="34" r="9.500" fill={C.lemon} /><path d="M42 25v18M33 34h18M35.600 27.600l12.800 12.800M48.400 27.600L35.600 40.400" stroke={C.orange} strokeWidth="1.800" />
    <path d="M56 21C64 14 79 18 78 29C77 41 67 49 63 48C58 46 49 29 56 21Z" fill={C.coral} />
    <path d="M55 23Q56 13 65 14Q74 11 79 23Q72 19 69 25Q63 18 55 23Z" fill={C.green} />
    <path d="M60 28v2M73 28v2M66.500 32v2M61 36v2" stroke={C.lemon} strokeWidth="2" strokeLinecap="round" />
    <circle cx="82" cy="40" r="6.500" fill={C.blue} /><circle cx="51" cy="42" r="6.500" fill={C.blue} /><circle cx="72" cy="44" r="6" fill={C.blue} />
    <path d="M26 44Q60 40 94 44C95 65 80 79 60 79C40 79 25 65 26 44Z" fill={C.main} />
    <path d="M34 53Q37 65 46 70" fill="none" stroke={C.tint} strokeWidth="4" strokeLinecap="round" />
    <Flower x={66} y={61} r={9} fill={C.lemon} center={C.orange} />
  </> },
  water: { ground: "var(--d-water)", art: <>
    <g transform="rotate(8 60 46)">
      <path d="M50 20C50 5 70 5 70 20" fill="none" stroke={C.main} strokeWidth="5" strokeLinecap="round" />
      <path d="M43 30H77Q80 52 77 79Q76 85 60 85Q44 85 43 79Q40 52 43 30Z" fill={C.blue} />
      <path d="M41.500 48Q51 43 60 48T78.500 48Q79 64 77 79Q76 85 60 85Q44 85 43 79Q41 64 41.500 48Z" fill={C.deep} />
      <path d="M43 19Q60 16 77 19Q80 20 80 25Q80 31 77 32Q60 34 43 32Q40 31 40 25Q40 20 43 19Z" fill={C.main} />
      <path d="M49 39V47" stroke={C.cream} strokeWidth="4" strokeLinecap="round" />
      <Flower x={60} y={64} r={13} fill={C.lemon} center={C.orange} />
    </g>
    <path d="M27 34C33 42 34 46 31 50C28 54 21 53 20 48C19 44 23 40 27 34Z" fill={C.blue} />
    <path d="M97 53C102 60 103 63 100 66C97 69 92 68 91 64C91 60 94 58 97 53Z" fill={C.blue} />
  </> },
  workout: { ground: "var(--d-workout)", art: <>
    <g transform="rotate(-24 60 47)">
      <path d="M22 47H98" stroke={C.ink} strokeWidth="8" strokeLinecap="round" />
      <rect x="27" y="31" width="11" height="32" rx="5" fill={C.orange} /><rect x="82" y="31" width="11" height="32" rx="5" fill={C.orange} />
      <rect x="35" y="23" width="14" height="48" rx="6.500" fill={C.main} /><rect x="71" y="23" width="14" height="48" rx="6.500" fill={C.main} />
      <path d="M40 31v13M76 31v13" stroke={C.tint} strokeWidth="3.500" strokeLinecap="round" />
    </g>
    <Ticks color={C.coral} d="M31 27L26 20M41 21L40 13M23 36L15 33" />
    <Flower x={89} y={71} r={11} fill={C.coral} />
  </> },
  read: { ground: "var(--d-read)", art: <>
    <path d="M60 49C61 36 56 30 60 21" fill="none" stroke={C.green} strokeWidth="4.500" strokeLinecap="round" />
    <Leaf x={60} y={39} turn={-28} s={0.85} /><Leaf x={59} y={43} turn={208} s={0.75} />
    <path d="M17 41Q39 32 60 43Q81 32 103 41L104 75Q81 69 60 80Q39 69 16 75Z" fill={C.main} />
    <path d="M23 37Q43 31 60 43V74Q43 62 23 68Z" fill={C.cream} /><path d="M97 37Q77 31 60 43V74Q77 62 97 68Z" fill={C.page} />
    <path d="M31 46Q42 44 51 49M31 54Q42 52 51 57M69 49Q78 44 89 46M69 57Q78 52 89 54" fill="none" stroke={C.tint} strokeWidth="3" strokeLinecap="round" />
    <path d="M81 64L82 82L87 77L92 81L91 65Z" fill={C.coral} />
    <Flower x={60} y={18} r={15} fill={C.orange} />
  </> },
  hands: { art: <>
    <Ticks color={C.main} d="M60 14V5M49 17L44 9M71 17L76 9" />
    {[{ at: "translate(39 50) rotate(13)", drink: C.green, foam: C.leaf }, { at: "translate(81 50) rotate(-13)", drink: C.orange, foam: C.peach }].map((g) => (
      <g key={g.at} transform={g.at}>
        <path d="M-18 -24Q0 -27 18 -24L14 28Q13 33 0 33Q-13 33 -14 28Z" fill={C.cream} />
        <path d="M-15.500 -11Q-6 -15 0 -11T15.500 -11L12.500 26Q12 30 0 30Q-12 30 -12.500 26Z" fill={g.drink} />
        <path d="M-15.500 -11Q-6 -15 0 -11T15.500 -11L15 -4Q6 0 0 -4T-15 -4Z" fill={g.foam} />
        <rect x="-8" y="3" width="9" height="9" rx="2.500" fill={C.cream} opacity=".6" transform="rotate(-14 -4 7)" /><rect x="1" y="13" width="8" height="8" rx="2.500" fill={C.cream} opacity=".6" transform="rotate(12 5 17)" />
      </g>
    ))}
    <Flower x={24} y={76} r={11} fill={C.tint} /><Flower x={97} y={77} r={9} fill={C.coral} />
  </> },
  desk: { art: <>
    <path d="M58 60C56 46 45 42 38 33M60 60C61 45 60 36 61 24M62 60C65 48 76 45 83 37" fill="none" stroke={C.stem} strokeWidth="4.500" strokeLinecap="round" />
    <Leaf x={60} y={50} turn={-18} fill={C.stem} s={0.8} /><Leaf x={59} y={53} turn={200} fill={C.stem} s={0.8} />
    <Flower x={35} y={30} r={16} fill={C.lemon} center={C.orange} turn={-14} /><Flower x={86} y={33} r={16} fill={C.cream} center={C.orange} turn={14} />
    <Flower x={61} y={20} r={19} fill={C.main} face />
    <path d="M38 57Q60 53 82 57L81 66Q60 69 39 66Z" fill={C.coral} /><path d="M42 66Q60 69 78 66L73 85Q60 88 47 85Z" fill={C.clay} />
  </> },
  friends: { art: <>
    <Flower x={40} y={27} r={24} fill={C.orange} face turn={-10} /><Flower x={82} y={28} r={23} fill={C.sky} face turn={9} />
    <Flower x={82} y={65} r={24} fill={C.pink} face turn={-6} /><Flower x={40} y={65} r={24} fill={C.yellow} center={C.cream} face turn={8} />
  </> },
};

/** The first screen and the recap open on the app's name, with two smiling flowers for its Os. */
const BLOOM = <>
  <g fill="none" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round">
    <path d="M34 24Q27 80 36 140M34 24C84 8 112 44 84 68C72 78 54 78 38 79C96 72 124 108 90 132C74 144 52 142 36 140" stroke={C.main} />
    <path d="M150 22Q143 80 151 136Q178 141 204 131" stroke={C.green} />
    <path d="M150 294Q154 236 160 182Q180 222 199 246Q216 218 240 180Q243 240 253 292" stroke={C.main} />
  </g>
  <Flower x={283} y={78} r={78} fill={C.orange} center={C.cream} face turn={-8} />
  <Flower x={67} y={236} r={74} fill={C.pink} center={C.cream} face turn={8} />
  <Flower x={312} y={258} r={42} fill={C.sky} center={C.yellow} />
</>;

/** Groovy opens on a rainbow with a smiling flower for a sun. */
const RAINBOW = <>
  {[C.pink, C.yellow, C.sky].map((c, i) => { const r = 142 - i * 30; return <path key={c} d={`M${180 - r} 268V188A${r} ${r} 0 0 1 ${180 + r} 188V268`} fill="none" stroke={c} strokeWidth="31" />; })}
  <Flower x={180} y={196} r={62} fill={C.lemon} center={C.yellow} face />
  <path d="M8 268Q30 236 62 250Q86 222 116 250Q140 236 152 268Q150 296 80 296Q10 296 8 268Z" fill={C.lemon} /><path d="M208 268Q222 236 248 250Q276 222 300 250Q332 236 352 268Q350 296 280 296Q210 296 208 268Z" fill={C.lemon} />
  <Flower x={52} y={272} r={27} fill={C.pink} center={C.lemon} face turn={-8} /><Flower x={306} y={272} r={27} fill={C.orange} center={C.lemon} face turn={8} />
  <path d="M26 40L31 53L45 54L34 63L38 77L26 69L14 77L18 63L7 54L21 53Z M334 24L338 38L352 42L338 46L334 60L330 46L316 42L330 38Z M320 92v18M311 101h18M313.600 94.600l12.800 12.800M326.400 94.600l-12.800 12.800" fill={C.lemon} stroke={C.lemon} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
</>;

/** Boutique opens on a flower stall under a scalloped awning. */
const STALL = <>
  <path d="M52 90V292M308 90V292" stroke={C.ink} strokeWidth="9" strokeLinecap="square" />
  <rect x="56" y="100" width="248" height="120" fill={C.cream} />
  <path d="M110 214C108 180 96 168 92 150M116 214C118 176 122 160 124 138M122 214C128 188 146 178 152 164M212 214C208 184 196 176 194 160M220 214C222 176 226 156 226 140M228 214C234 188 254 176 260 158" fill="none" stroke={C.stem} strokeWidth="5" strokeLinecap="round" />
  <Leaf x={112} y={196} turn={200} s={1.1} fill={C.stem} /><Leaf x={124} y={194} turn={-20} s={1.1} fill={C.stem} /><Leaf x={214} y={196} turn={200} s={1.1} fill={C.stem} /><Leaf x={226} y={194} turn={-20} s={1.1} fill={C.stem} />
  <Flower x={88} y={150} r={24} fill={C.orange} center={C.lemon} /><Flower x={154} y={160} r={24} fill={C.sky} center={C.main} /><Flower x={122} y={134} r={29} fill={C.main} center={C.lemon} />
  <Flower x={192} y={158} r={24} fill={C.yellow} center={C.coral} /><Flower x={264} y={154} r={25} fill={C.pink} center={C.main} /><Flower x={228} y={134} r={29} fill={C.coral} center={C.lemon} />
  <path d="M88 196H148L140 236H96Z" fill={C.sky} /><path d="M192 196H252L244 236H200Z" fill={C.orange} />
  <rect x="34" y="228" width="292" height="18" fill={C.ink} /><rect x="46" y="246" width="268" height="54" fill={C.yellow} />
  {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${46 + i * 44.667} 246h44.667a22.333 15 0 0 1 -44.667 0Z`} fill={C.main} />)}
  {Array.from({ length: 7 }, (_, i) => { const a = 66 + i * (228 / 7), b = 24 + i * (312 / 7), w = 312 / 7; return <path key={i} d={`M${a} 20H${a + 228 / 7}L${b + w} 88A${w / 2} 20 0 0 1 ${b} 88Z`} fill={i % 2 ? C.cream : C.main} />; })}
  <rect x="60" y="10" width="240" height="14" fill={C.ink} />
</>;

/** Boutique's stand-in for the group of smiling flowers. */
const BOUQUET = <>
  <path d="M60 60L45 30M60 60L60 22M60 60L77 30M60 60L36 45M60 60L85 46" stroke={C.stem} strokeWidth="3.500" />
  <Leaf x={36} y={52} turn={190} fill={C.stem} /><Leaf x={84} y={52} turn={-10} fill={C.stem} />
  <Flower x={39} y={25} r={14} fill={C.orange} center={C.lemon} /><Flower x={81} y={25} r={14} fill={C.sky} center={C.main} /><Flower x={33} y={46} r={12} fill={C.cream} center={C.orange} /><Flower x={87} y={46} r={12} fill={C.coral} center={C.lemon} />
  <Flower x={60} y={18} r={15} fill={C.yellow} center={C.coral} /><Flower x={60} y={43} r={16} fill={C.main} center={C.lemon} />
  <path d="M34 53L60 60L86 53L70 84H50Z" fill={C.cream} /><path d="M34 53L60 60L55 84H50Z" fill={C.peach} />
  <path d="M47 69H73L71 75H49Z" fill={C.ink} /><path d="M60 72L50 65V79ZM60 72L70 65V79Z" fill={C.ink} />
</>;

const SCENES: Record<string, { box: string; art: ReactNode }> = { bloomy: { box: "-10 -4 374 326", art: BLOOM }, groovy: { box: "0 10 360 292", art: RAINBOW }, boutique: { box: "14 6 336 302", art: STALL } };

export function Illustration({ of, frame, className }: { of: string; frame?: "none" | "side" | "wide"; className?: string }) {
  const skin = useSkin((s) => s.skin);
  const { ground, art } = DRAWINGS[of] ?? {};
  if (!art || frame === "none") return null;
  const scene = SCENES[skin];
  if (frame === "wide" && scene) return <svg viewBox={scene.box} className={className} aria-hidden>{scene.art}</svg>;
  return (
    <svg viewBox={frame ? "15 0 90 90" : "0 0 120 90"} preserveAspectRatio={frame ? "xMidYMid" : "xMidYMid slice"} className={className} aria-hidden>
      {!frame && <rect width="120" height="90" fill={ground} />}
      <g className={frame ? undefined : "origin-center scale-[.82]"} style={{ transformBox: "view-box" }}>{of === "friends" && skin === "boutique" ? BOUQUET : art}</g>
    </svg>
  );
}
