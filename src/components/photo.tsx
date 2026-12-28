"use client";

import { Camera, Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "@/lib/store";
import { Avatar, Button, cx, Sheet, useAction } from "./ui";

const OUT = 400;

/** Your picture, with a way to add, change or remove it. */
export function PhotoPicker({ name, color, size, center, children }: { name: string; color: string; size: number; center?: boolean; children?: ReactNode }) {
  const { me, photos, setPhoto, say } = useApp();
  const file = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [open, setOpen] = useState(false);
  // Someone still setting up has no profile yet, so remember what they just added.
  const [fresh, setFresh] = useState<string | null>(null);
  const { busy, run } = useAction();
  const src = me ? photos[me.id] : fresh ?? undefined;

  const pick = (f?: File) => {
    if (!f) return;
    const url = URL.createObjectURL(f), i = new Image();
    i.onload = () => { setImg(i); setOpen(true); };
    i.onerror = () => { URL.revokeObjectURL(url); say("That photo couldn’t be opened. Try another one?"); };
    i.src = url;
  };
  useEffect(() => () => { if (img) URL.revokeObjectURL(img.src); }, [img]);

  const link = "press relative min-h-11 text-sm font-semibold";
  const choose = () => file.current?.click();
  const remove = () => void run(async () => { await setPhoto(null); setFresh(null); setOpen(false); say("Photo removed"); }, "Couldn’t remove it. Try again?");
  return (
    <div className={cx(center && "flex flex-col items-center")}>
      <input ref={file} type="file" accept="image/*" hidden aria-label="Choose a photo" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => { if (!src) return choose(); setImg(null); setOpen(true); }} disabled={busy} aria-label={src ? "Change or remove your photo" : "Choose a photo"} data-round className="press relative shrink-0 rounded-full">
          <Avatar name={name || "?"} color={color} size={size} src={src ?? null} />
          <span className={cx("absolute grid place-items-center rounded-full bg-white shadow-[inset_0_0_0_1px_var(--line)]", size < 90 ? "-bottom-1 -right-1 size-6.5" : "bottom-0 right-0 size-8")}><Camera size={size < 90 ? 14 : 16} /></span>
        </button>
        {children}
      </div>
      <div className="mt-1.5 flex gap-5">
        <button type="button" onClick={choose} disabled={busy} className={link}>{src ? "Change photo" : "Add a photo"}</button>
        {src && <button type="button" disabled={busy} className={link} onClick={remove}>Remove photo</button>}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={img ? "Position your photo" : "Your photo"}>
        {!img && (
          <>
            <div className="mb-6 flex justify-center"><Avatar name={name || "?"} color={color} size={140} src={src ?? null} /></div>
            <Button onClick={choose} disabled={busy}>Choose a new photo</Button>
            <Button kind="cream" className="mt-2" onClick={remove} disabled={busy}>{busy ? "Removing…" : "Remove photo"}</Button>
          </>
        )}
        {img && <Cropper key={img.src} img={img} busy={busy} onDone={(jpeg) => void run(async () => { setFresh(await setPhoto(jpeg)); setOpen(false); say("Photo saved"); }, "Your photo didn’t save. Try again?")} />}
      </Sheet>
    </div>
  );
}

/** Drag to move, pinch or slide to zoom. Hands back a small square JPEG. */
export function Cropper({ img, busy, onDone, tall, action = "Use this photo", working = "Saving…", children }: { img: HTMLImageElement; busy: boolean; onDone: (jpeg: Blob) => void; tall?: boolean; action?: string; working?: string; children?: ReactNode }) {
  // Profile photos are circles. Photos of the day are taller than they are wide, and bigger.
  const SW = tall ? 248 : 264, SH = tall ? 310 : 264, out = tall ? 1080 : OUT;
  const w = img.naturalWidth, h = img.naturalHeight, base = Math.max(SW / w, SH / h);
  const [v, setV] = useState({ x: 0, y: 0, z: 1 });
  const fingers = useRef(new Map<number, { x: number; y: number }>());

  const fit = (n: { x: number; y: number; z: number }) => {
    const z = Math.max(1, Math.min(4, n.z));
    const mx = (w * base * z - SW) / 2, my = (h * base * z - SH) / 2;
    return { z, x: Math.max(-mx, Math.min(mx, n.x)), y: Math.max(-my, Math.min(my, n.y)) };
  };
  /** Zooms around the middle of the circle. */
  const zoom = (z: number) => setV((o) => { const t = Math.max(1, Math.min(4, z)); return fit({ z: t, x: (o.x * t) / o.z, y: (o.y * t) / o.z }); });

  const move = (e: React.PointerEvent) => {
    const f = fingers.current, was = f.get(e.pointerId);
    if (!was) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...f].find(([id]) => id !== e.pointerId)?.[1];
    f.set(e.pointerId, now);
    const share = f.size;
    const k = other ? Math.hypot(now.x - other.x, now.y - other.y) / (Math.hypot(was.x - other.x, was.y - other.y) || 1) : 1;
    setV((o) => fit({ z: o.z * k, x: o.x * k + (now.x - was.x) / share, y: o.y * k + (now.y - was.y) / share }));
  };
  const lift = (e: React.PointerEvent) => fingers.current.delete(e.pointerId);

  const done = () => {
    const scale = base * v.z, cw = SW / scale, ch = SH / scale;
    const c = document.createElement("canvas");
    c.width = out;
    c.height = Math.round((out * SH) / SW);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(img, w / 2 - v.x / scale - cw / 2, h / 2 - v.y / scale - ch / 2, cw, ch, 0, 0, c.width, c.height);
    c.toBlob((b) => { if (b) onDone(b); else useApp.getState().say("That photo couldn’t be used. Try another one?"); }, "image/jpeg", tall ? 0.82 : 0.86);
  };

  return (
    <div data-vaul-no-drag>
      <div onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); if (fingers.current.size < 2) fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift}
        className={cx("relative mx-auto touch-none cursor-grab select-none overflow-hidden bg-cream-2 active:cursor-grabbing", tall ? "rounded-[20px]" : "pin-crop rounded-full")} style={{ width: SW, height: SH }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.src} alt="Your photo" draggable={false} className="pointer-events-none absolute left-1/2 top-1/2 max-w-none" style={{ width: w * base, height: h * base, transform: `translate(-50%, -50%) translate(${v.x}px, ${v.y}px) scale(${v.z})` }} />
      </div>
      <p className={cx("text-center text-sm text-soft", tall ? "mt-2.5" : "mt-4")}>{tall ? "Drag to move. Pinch to zoom." : "Drag to move. Pinch or slide to zoom."}</p>
      {!tall && <div className="mx-auto mt-2 flex max-w-72 items-center gap-1">
        <button type="button" aria-label="Zoom out" onClick={() => zoom(v.z - 0.25)} className="press grid size-11 shrink-0 place-items-center"><Minus size={17} /></button>
        <input type="range" aria-label="Zoom" min={1} max={4} step={0.01} value={v.z} onChange={(e) => zoom(Number(e.target.value))} className="h-11 min-w-0 flex-1 accent-ink" />
        <button type="button" aria-label="Zoom in" onClick={() => zoom(v.z + 0.25)} className="press grid size-11 shrink-0 place-items-center"><Plus size={17} /></button>
      </div>}
      {children}
      <Button className="mt-4" disabled={busy} onClick={done}>{busy ? working : action}</Button>
    </div>
  );
}
