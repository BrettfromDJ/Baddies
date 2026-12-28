"use client";

import { Check, Minus, Plus, X } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Drawer } from "vaul";
import { useSkin } from "@/lib/skin";
import { useApp } from "@/lib/store";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Colours people pick for themselves. */
export const COLORS: Record<string, { bg: string; fg: string }> = {
  olive: { bg: "#b9d59a", fg: "#2c3d17" },
  blue: { bg: "#a9cdf0", fg: "#17395a" },
  pink: { bg: "#f7b3cf", fg: "#5c1c38" },
  tomato: { bg: "#f8bd9c", fg: "#5a2710" },
  plum: { bg: "#cdb8ea", fg: "#38215a" },
  gold: { bg: "#f6df7a", fg: "#4c3a05" },
  forest: { bg: "#66803f", fg: "#fdf8bd" },
  burgundy: { bg: "#84594a", fg: "#fde3ec" },
};
export const colorOf = (c: string) => COLORS[c] ?? COLORS.olive;

/** Someone’s photo, or their initial on their color. src overrides the saved photo; null means none. */
export function Avatar({ id, name, color, size = 40, src }: { id?: string; name: string; color: string; size?: number; src?: string | null }) {
  const saved = useApp((s) => (id ? s.photos[id] : undefined));
  const [broken, setBroken] = useState("");
  const charm = useSkin((s) => s.skin) === "charm";
  const c = colorOf(color), photo = src === undefined ? saved : src;
  if (charm) return (
    <span className="person relative grid shrink-0 place-items-center font-semibold leading-none text-ink" data-color={COLORS[color] ? color : "olive"} style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden>
      {[...name.trim()][0]?.toUpperCase()}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && photo !== broken && <img src={photo} alt="" draggable={false} onError={() => setBroken(photo)} className="absolute left-[18%] top-[19%] size-[64%] rounded-full object-cover" />}
    </span>
  );
  return (
    <span className="relative grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold leading-none" style={{ width: size, height: size, background: c.bg, color: c.fg, fontSize: size * 0.44 }} aria-hidden>
      {[...name.trim()][0]?.toUpperCase()}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && photo !== broken && <img src={photo} alt="" draggable={false} onError={() => setBroken(photo)} className="absolute inset-0 size-full object-cover" />}
    </span>
  );
}

/** An avatar with a progress ring in four segments, one per shared goal. */
export function RingAvatar({ id, name, color, done, size = 64 }: { id?: string; name: string; color: string; done: number; size?: number }) {
  const charm = useSkin((s) => s.skin) === "charm";
  const r = size / 2 - 2, len = 2 * Math.PI * r, seg = len / 4;
  if (charm) return (
    <span className="relative block" style={{ width: size, height: size }}>
      <Avatar id={id} name={name} color={color} size={size} />
      {done === 4 && <span className="done-flower absolute -bottom-1 -right-1 grid size-8 place-items-center text-ink"><Check size={13} strokeWidth={3.500} /></span>}
    </span>
  );
  return (
    <span className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="3.500" strokeLinecap="round"
            stroke={i < done ? "var(--pink)" : "var(--cream-2)"} strokeDasharray={`${seg - 7} ${len}`} strokeDashoffset={-(i * seg + 3.500)}
            style={{ transition: "stroke 400ms" }} />
        ))}
      </svg>
      <Avatar id={id} name={name} color={color} size={size - 13} />
      {done === 4 && (
        <span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-pink text-ink ring-2 ring-white"><Check size={12} strokeWidth={3.500} /></span>
      )}
    </span>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "dark" | "pink" | "cream" | "outline" | "white"; small?: boolean };
export function Button({ kind = "dark", small, className, ...p }: BtnProps) {
  const kinds = { dark: "bg-ink text-white", pink: "bg-pink text-ink", cream: "bg-cream text-ink", outline: "border border-ink/25 text-ink", white: "bg-white text-ink" };
  return <button type="button" data-kind={kind} {...p} className={cx("press inline-flex items-center justify-center gap-2 rounded-full font-semibold disabled:!opacity-100 disabled:!bg-cream-2 disabled:!text-soft", small ? "h-11 px-5 text-sm" : "h-13 w-full px-6 text-base", kinds[kind], className)} />;
}

/** Runs an action, showing its failure as a toast. busy guards against double taps. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>, fail = "Something went wrong. Try again?") => {
    if (busy) return false;
    setBusy(true);
    try { await f(); return true; } catch { useApp.getState().say(navigator.onLine ? fail : "You’re offline. Try again in a bit."); return false; } finally { setBusy(false); }
  };
  return { busy, run };
}

export function Sheet({ open, onClose, title, children, hideTitle }: { open: boolean; onClose: () => void; title: string; children: ReactNode; hideTitle?: boolean }) {
  return (
    <Drawer.Root open={open} onOpenChange={(o) => !o && onClose()} noBodyStyles>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45" />
        <Drawer.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-[480px] flex-col rounded-t-[28px] bg-paper">
          <Drawer.Handle className="!mt-2.5 !h-1 !w-9 !bg-cream-2" />
          <div className={cx("flex items-start justify-between gap-4 px-5 pt-5", hideTitle && "sr-only")}>
            <Drawer.Title className="display title">{title}</Drawer.Title>
            {!hideTitle && <button type="button" onClick={onClose} aria-label="Close" className="press -mr-1 -mt-1.5 grid size-11 shrink-0 place-items-center rounded-full bg-cream"><X size={18} /></button>}
          </div>
          <div className="scroll-area px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-soft">{hint}</span>}
    </label>
  );
}
export const inputClass = "h-13 w-full rounded-2xl bg-white px-4 shadow-[inset_0_0_0_1px_var(--line)] outline-none placeholder:text-soft/70 focus:ring-2 focus:ring-ink";

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx("relative h-8 w-13 shrink-0 before:absolute before:-inset-1.5 before:content-[''] rounded-full transition-colors duration-200", on ? "bg-pink" : "bg-cream-2")}>
      <span className={cx("absolute left-0.5 top-0.5 size-7 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease)]", on && "translate-x-5")} />
    </button>
  );
}

export function Choice<T extends string | number | null>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cx("press h-11 rounded-full px-4 text-sm font-semibold", value === o.value ? "bg-ink text-white" : "bg-cream")}>{o.label}</button>
      ))}
    </div>
  );
}

export function Stepper({ label, value, onChange, step, min, max, unit }: { label: string; value: number; onChange: (n: number) => void; step: number; min: number; max: number; unit: string }) {
  const set = (n: number) => onChange(Math.max(min, Math.min(max, n)));
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="font-semibold">{label}</span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label={`Less ${label}`} disabled={value <= min} onClick={() => set(value - step)} className="press grid size-11 place-items-center rounded-full bg-white"><Minus size={17} /></button>
        <span className="w-20 text-center tabular-nums" aria-live="polite">{value} {unit}</span>
        <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => set(value + step)} className="press grid size-11 place-items-center rounded-full bg-white"><Plus size={17} /></button>
      </div>
    </div>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const charm = useSkin((s) => s.skin) === "charm";
  return (
    <div role="group" aria-label="Your color" className="-mx-1 grid grid-cols-8">
      {Object.entries(COLORS).map(([k, c]) => (
        <button key={k} type="button" aria-label={k} aria-pressed={value === k} onClick={() => onChange(k)}
          className="press grid aspect-square w-full place-items-center p-1">{charm ? <span data-color={k} data-on={value === k || undefined} className="person size-full" /> : <span className={cx("size-full rounded-full ring-offset-2 ring-offset-paper", value === k && "ring-2 ring-ink")} style={{ background: c.bg }} />}</button>
      ))}
    </div>
  );
}
