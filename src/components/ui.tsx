"use client";

import { Minus, Plus, X } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Drawer } from "vaul";
import { useApp } from "@/lib/store";
import { COLORS, Flower, FULL } from "./flower";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "dark" | "cream" | "white"; small?: boolean };
export function Button({ kind = "dark", small, className, ...p }: BtnProps) {
const kinds = { dark: "bg-ink text-white", cream: "bg-cream text-ink", white: "bg-white text-ink" };
  return <button type="button" {...p} className={cx("press inline-flex items-center justify-center gap-2 rounded-full font-semibold disabled:!opacity-100 disabled:!bg-cream-2 disabled:!text-soft", small ? "h-11 px-5 text-[15px]" : "h-14 w-full px-6", kinds[kind], className)} />;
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

/** A quiet text action. Bold ink, no box. */
export function TextButton({ className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={cx("press relative min-h-11 shrink-0 font-semibold before:absolute before:-inset-x-2.5 before:inset-y-0", className)} />;
}

/** One line in a list: thin rules between lines instead of boxes around them. */
export const rowClass = "flex min-h-15 items-center gap-3.5 border-t border-line";

/** The round check at the end of a goal. */
export function CheckMark({ done, color, on }: { done: boolean; color: string; on: string }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
      <circle cx="14" cy="14" r="13.200" fill="none" stroke="var(--ink)" strokeOpacity=".36" strokeWidth="1.500" />
      <g className="origin-center transition-transform duration-300 ease-[cubic-bezier(.3,1.5,.5,1)]" style={{ transform: `scale(${done ? 1 : 0})` }}><circle cx="14" cy="14" r="14" fill={color} /><path d="m8.500 14.500 3.700 3.700 7.300-7.700" fill="none" stroke={on} strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" /></g>
    </svg>
  );
}

/** ground colors the whole sheet, for sheets that are about one person. */
export function Sheet({ open, onClose, title, children, hideTitle, ground }: { open: boolean; onClose: () => void; title: string; children: ReactNode; hideTitle?: boolean; ground?: string }) {
  return (
    <Drawer.Root open={open} onOpenChange={(o) => !o && onClose()} noBodyStyles>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-ink/45" />
        <Drawer.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-[480px] flex-col rounded-t-[24px] bg-paper" style={{ background: ground }}>
          <div className="flex items-center justify-between gap-4 px-6 pt-4">
            <Drawer.Title className={cx("display title", hideTitle && "sr-only")}>{title}</Drawer.Title>
            <button type="button" onClick={onClose} aria-label="Close" className="press -mr-3 ml-auto grid size-11 shrink-0 place-items-center"><X size={22} strokeWidth={1.8} /></button>
          </div>
          <div className="scroll-area px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[15px] font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[15px] text-soft">{hint}</span>}
    </label>
  );
}
export const inputClass = "h-14 w-full rounded-2xl bg-white px-4 shadow-[inset_0_0_0_1px_var(--line)] outline-none placeholder:text-soft/70 focus:ring-2 focus:ring-ink";

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx("relative h-8 w-13 shrink-0 before:absolute before:-inset-1.5 before:content-[''] rounded-full transition-colors duration-200", on ? "bg-ink" : "bg-cream-2")}>
      <span className={cx("absolute left-0.5 top-0.5 size-7 rounded-full bg-white transition-transform duration-200 ease-[var(--ease)]", on && "translate-x-5")} />
    </button>
  );
}

export function Choice<T extends string | number | null>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cx("press h-11 rounded-full px-3 text-[15px] font-semibold", value === o.value ? "bg-ink text-white" : "bg-cream")}>{o.label}</button>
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
  return (
    <div role="group" aria-label="Your color" className="-mx-2 grid grid-cols-4 gap-1">
      {Object.entries(COLORS).map(([k, c]) => (
        <button key={k} type="button" aria-label={c.name} aria-pressed={value === k} onClick={() => onChange(k)} className="press grid place-items-center rounded-2xl py-2 transition-colors" style={{ background: value === k ? c.t : undefined }}>
          <Flower petals={FULL} tone={c} size={48} />
        </button>
      ))}
    </div>
  );
}
