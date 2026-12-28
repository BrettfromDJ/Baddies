"use client";

import { Camera, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import { addDays, formatDay, timeAgo } from "@/lib/dates";
import { CORE, CORE_LABEL, entryOf } from "@/lib/goals";
import { matchBar, useSkin } from "@/lib/skin";
import { useApp } from "@/lib/store";
import type { CoreGoal, Moment } from "@/lib/types";
import { burst, rise } from "./charm/fx";
import { Charm, GOAL_CHARM } from "./charm/kit";
import { Spin } from "./charm/toy";
import { Cropper } from "./photo";
import { Avatar, cx, inputClass, Sheet, useAction } from "./ui";

export const REACTIONS = ["❤️", "😂", "👏", "💪", "🔥", "😮"];

/** What’s open: a photo being shared, or a run of photos being looked at. */
const useMoments = create<{ img: HTMLImageElement | null; view: { list: string[]; at: number } | null }>(() => ({ img: null, view: null }));
const INPUT = "moment-file";
/** Opens the phone’s camera or library. Phones only allow this straight from a tap. */
export const takePhoto = () => (document.getElementById(INPUT) as HTMLInputElement | null)?.click();
const look = (list: Moment[], at: number) => useMoments.setState({ view: { list: list.map((m) => m.id), at } });

export const useMyPhoto = () => useApp((s) => s.moments?.find((m) => m.user_id === s.me?.id && m.day === s.today) ?? null);
export const usePhotosOn = () => useApp((s) => s.moments !== null);

/** One picture, once its private address arrives. */
function Picture({ m, className, onLoad }: { m: Moment; className?: string; onLoad?: () => void }) {
  const url = useApp((s) => s.momentUrls[m.file]?.url);
  const [bad, setBad] = useState("");
  useEffect(() => { useApp.getState().needUrls([m.file]); }, [m.file]);
  // eslint-disable-next-line @next/next/no-img-element
  return url && url !== bad ? <img src={url} alt="" draggable={false} decoding="async" onLoad={onLoad} className={className}
    onError={() => { setBad(url); const { [m.file]: _, ...momentUrls } = useApp.getState().momentUrls; useApp.setState({ momentUrls }); useApp.getState().needUrls([m.file]); }} /> : <span className={cx(className, "block bg-cream-2")} />;
}

const nameFor = (id: string) => { const { me, members } = useApp.getState(); return id === me?.id ? "You" : members.find((x) => x.id === id)?.name ?? "Former member"; };
const labelOf = (m: Moment) => `${nameFor(m.user_id) === "You" ? "Your" : `${nameFor(m.user_id)}’s`} photo, ${formatDay(m.day, { weekday: "long", month: "long", day: "numeric" })}${m.caption ? `. ${m.caption}` : ""}`;

function Tile({ m, onClick, i, small }: { m: Moment; onClick: () => void; i: number; small?: boolean }) {
  const rs = useApp((s) => s.momentReactions).filter((r) => r.moment_id === m.id);
  const member = useApp((s) => s.members.find((x) => x.id === m.user_id));
  return (
    <button type="button" onClick={onClick} aria-label={labelOf(m)} className="press relative block w-full">
      <span style={{ ["--tilt" as string]: `${[-2.2, 1.6, -1, 2.4][i % 4]}deg` }} className="print relative block aspect-[4/5] overflow-hidden rounded-[10px]"><Picture m={m} className="absolute inset-0 size-full object-cover" /></span>
      {!small && <span className="mt-2.5 flex items-center gap-1.5 px-0.5 text-left leading-none"><Avatar id={member?.id} name={nameFor(m.user_id)} color={member?.color ?? "olive"} size={29} /><span className="min-w-0 flex-1 truncate py-0.5 text-[13px] font-semibold">{nameFor(m.user_id)}</span><span className="text-xs text-soft">{timeAgo(m.created_at)}</span></span>}
      {small && <span className="absolute -bottom-1.5 -left-1.5"><Avatar id={member?.id} name={nameFor(m.user_id)} color={member?.color ?? "olive"} size={32} /></span>}
      {rs.length > 0 && <span className={cx("absolute right-2.5 flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 text-[13px] shadow-[0_1px_4px_rgb(60_20_120/0.18)]", small ? "bottom-2.5" : "bottom-[46px]")}>{[...new Set(rs.map((r) => r.emoji))].slice(0, 3).join("")}{rs.length > 1 && <span className="text-xs font-semibold">{rs.length}</span>}</span>}
    </button>
  );
}

/** Today screen: the circle’s latest photos in a row, starting with yours. */
export function PhotoRow() {
  const { me, moments, today, day } = useApp();
  const charm = useSkin((s) => s.skin) === "charm";
  const mine = useMyPhoto();
  if (!moments) return null;
  // Looking at today also shows yesterday’s, so mornings aren’t empty.
  const list = moments.filter((m) => m.day === day || (day === today && m.day === addDays(today, -1))).sort((a, b) => Number(b.id === mine?.id) - Number(a.id === mine?.id) || b.created_at.localeCompare(a.created_at));
  const add = day === today && !mine;
  if (!list.length && !add) return null;
  if (!list.length) return (
    <section className="px-4 pt-7" aria-label="Photo of the day">
      <button type="button" onClick={takePhoto} className="glow panel press flex w-full items-center gap-3 rounded-[16px] py-3 pl-4 pr-3 text-left">
        <span className="min-w-0 flex-1"><span className="display title block !text-ink">Photo of the day</span><span className="mb-3 mt-1 block font-medium">Show your circle one good moment.</span><span className="pill">Add yours</span></span>
        <span className="hello-float block w-[34%] shrink-0">{charm ? <Spin of="camera" /> : <Camera size={54} strokeWidth={1.4} className="mx-auto" />}</span>
      </button>
    </section>
  );
  return (
    <section className="pt-8" aria-label="Photo of the day">
      <h2 className="display title px-4">Photo of the day</h2>
      <div className="no-bar -mb-2 mt-3 flex gap-3.5 overflow-x-auto px-4 pb-4 pt-1">
        {add && (
          <button type="button" onClick={takePhoto} className="print glow panel press relative flex w-[148px] shrink-0 flex-col items-center justify-center gap-1 rounded-[12px]" style={{ ["--tilt" as string]: "-1.5deg" }}>
            <span className="hello-float block w-[74%]">{charm ? <Charm of="camera" className="w-full" /> : <Camera size={44} strokeWidth={1.4} className="mx-auto my-4" />}</span><span className="pill">Add yours</span>
          </button>
        )}
        {list.map((m, i) => <div key={m.id} className="w-[148px] shrink-0"><Tile m={m} i={i + 1} onClick={() => look(list, i)} />{m.user_id === me!.id && <span className="sr-only">Yours</span>}</div>)}
      </div>
    </section>
  );
}

/** Circle screen: every photo so far, newest first. */
export function PhotoWall() {
  const moments = useApp((s) => s.moments);
  const [more, setMore] = useState(6);
  if (!moments?.length) return null;
  return (
    <section className="px-4 pt-10" aria-label="Your photos">
      <h2 className="display title">Your photos</h2>
      <div className="mt-4 grid grid-cols-3 gap-x-3.5 gap-y-5">{moments.slice(0, more).map((m, i) => <Tile key={m.id} m={m} i={i} small onClick={() => look(moments, i)} />)}</div>
      {moments.length > more && <button type="button" data-kind="outline" className="pill press mx-auto mt-6 !flex" onClick={() => setMore((n) => n + 18)}>See more</button>}
    </section>
  );
}

/** Sharing and looking. Sits once at the top of the app, so any screen can open either. */
export function Moments() {
  const { img, view } = useMoments();
  const { entries, me, today, moments, shareMoment, say } = useApp();
  const charm = useSkin((s) => s.skin) === "charm";
  const { busy, run } = useAction();
  const [goal, setGoal] = useState<CoreGoal | null>(null);
  const [caption, setCaption] = useState("");
  const [open, setOpen] = useState(false);

  const pick = (f?: File) => {
    if (!f) return;
    const url = URL.createObjectURL(f), i = new Image();
    i.onload = () => {
      // Guess what it’s of: the goal finished most recently.
      const last = CORE.map((g) => entryOf(entries, me!.id, today, g)).filter((e) => e?.done).sort((a, b) => b!.updated_at.localeCompare(a!.updated_at))[0];
      setGoal((last?.goal as CoreGoal) ?? null); setCaption(""); setOpen(true);
      useMoments.setState({ img: i });
    };
    i.onerror = () => { URL.revokeObjectURL(url); say("That photo couldn’t be opened. Try another one?"); };
    i.src = url;
  };
  useEffect(() => () => { if (img) URL.revokeObjectURL(img.src); }, [img]);
  const list = view?.list.flatMap((id) => moments?.find((m) => m.id === id) ?? []) ?? [];

  return (
    <>
      <input id={INPUT} type="file" accept="image/*" hidden aria-label="Choose a photo of the day" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      <Sheet open={open} onClose={() => { if (!busy) setOpen(false); }} title="Photo of the day">
        {img && (
          <Cropper key={img.src} tall img={img} busy={busy} action="Share with your circle" working="Sharing…"
            onDone={(jpeg) => void run(async () => { await shareMoment({ day: today, goal, caption: caption.trim() }, jpeg); setOpen(false); say("Shared with your circle 📷"); if (charm) rise(null, 14); }, "Your photo didn’t send. Try again?")}>
            <input className={cx(inputClass, "mt-3")} placeholder="Say something about it" maxLength={140} value={caption} onChange={(e) => setCaption(e.target.value)} aria-label="Caption" />
            <div className="mt-3 grid grid-cols-4 gap-2" role="group" aria-label="What is it?">
              {CORE.map((g) => (
                <button key={g} type="button" aria-pressed={goal === g} onClick={(e) => { setGoal(goal === g ? null : g); if (charm && goal !== g) burst(e.currentTarget, { count: 5, power: 0.6 }); }} className={cx("press flex flex-col items-center rounded-2xl py-1.5 text-[13px] font-semibold", goal === g ? "bg-pink" : "bg-cream")}>
                  {charm && <Charm of={GOAL_CHARM[g]} className="size-10" />}<span className={cx(!charm && "py-1.5")}>{CORE_LABEL[g]}</span>
                </button>
              ))}
            </div>
          </Cropper>
        )}
      </Sheet>
      <AnimatePresence>{view && list.length > 0 && <Viewer key="viewer" list={list} at={view.at} onClose={() => useMoments.setState({ view: null })} />}</AnimatePresence>
    </>
  );
}

function Viewer({ list, at, onClose }: { list: Moment[]; at: number; onClose: () => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(at);
  useEffect(() => {
    row.current!.scrollLeft = at * row.current!.clientWidth;
    matchBar();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (step) row.current?.scrollBy({ left: step * row.current.clientWidth, behavior: "smooth" }); };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); matchBar(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label="Photos" data-top className="glow panel fixed inset-0 z-[45] mx-auto max-w-[480px] pt-[env(safe-area-inset-top)]" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: "spring", bounce: 0.2, duration: 0.45 }}>
      <button type="button" onClick={onClose} aria-label="Close" className="press absolute right-3 top-[calc(env(safe-area-inset-top)+10px)] z-10 grid size-11 place-items-center rounded-full bg-white"><X size={19} /></button>
      <div ref={row} className="no-bar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain" onScroll={(e) => setNow(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {list.map((m, i) => <div key={m.id} className="h-full w-full shrink-0 snap-center snap-always">{Math.abs(i - now) < 2 && <Slide m={m} on={i === now} onGone={onClose} />}</div>)}
      </div>
    </motion.div>,
    document.body,
  );
}

function Slide({ m, on, onGone }: { m: Moment; on: boolean; onGone: () => void }) {
  const { me, members, momentReactions, reactMoment, removeMoment, today, say } = useApp();
  const charm = useSkin((s) => s.skin) === "charm";
  const who = members.find((x) => x.id === m.user_id), mine = m.user_id === me!.id;
  const rs = momentReactions.filter((r) => r.moment_id === m.id), my = rs.find((r) => r.user_id === me!.id)?.emoji;
  const pic = useRef<HTMLDivElement>(null), tapped = useRef(0);
  const [sure, setSure] = useState(false);
  const { busy, run } = useAction();
  const love = (emoji: string, from: Element) => { if (my !== emoji) burst(from, { emoji, count: 14, power: 1.1 }); reactMoment(m.id, emoji); };
  return (
    <article aria-label={labelOf(m)} aria-hidden={!on || undefined} className="scroll-area flex h-full flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-2.5">
      <header className="flex min-h-12 items-center gap-2.5 pr-14"><Avatar id={who?.id} name={who?.name ?? "?"} color={who?.color ?? "olive"} size={46} /><span className="min-w-0"><span className="block truncate font-semibold">{nameFor(m.user_id)}</span><span className="block text-sm">{m.day === today ? timeAgo(m.created_at) === "now" ? "Just now" : `${timeAgo(m.created_at)} ago` : formatDay(m.day, { weekday: "long", month: "short", day: "numeric" })}</span></span></header>
      <div className="flex flex-1 flex-col justify-center py-3">
        <div ref={pic} className="frame-print relative mx-auto w-full rounded-[18px] bg-white p-2.5 pb-4" style={{ maxWidth: "min(100%, 50dvh)" }}
          onClick={(e) => { if (e.timeStamp - tapped.current < 320 && my !== "❤️") love("❤️", pic.current!); tapped.current = e.timeStamp; }}>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[11px]"><Picture m={m} className="absolute inset-0 size-full object-cover" /></div>
          {m.goal && charm && <Charm of={GOAL_CHARM[m.goal]} className="hello-float absolute -right-4 bottom-1 size-24" />}
          {(m.caption || (m.goal && !charm)) && <p className={cx("display mt-3 break-words px-1.5 text-[22px] !text-ink", m.goal && charm && "pr-16")}>{m.caption || CORE_LABEL[m.goal!]}</p>}
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[380px] justify-between gap-1.5" role="group" aria-label="React">
        {REACTIONS.map((e) => <button key={e} type="button" aria-label={`React ${e}`} aria-pressed={my === e} onClick={(ev) => love(e, ev.currentTarget)} className={cx("press grid aspect-square min-w-0 max-w-13 flex-1 place-items-center rounded-full text-[clamp(20px,6.4vw,26px)]", my === e ? "bg-[var(--neon,var(--pink))]" : "bg-white")}>{e}</button>)}
      </div>
      <p className="mt-3 min-h-6 text-center text-sm font-medium" aria-live="polite">{rs.length ? rs.map((r) => `${r.emoji} ${nameFor(r.user_id)}`).join("   ") : mine ? "No reactions yet" : "Double tap to love it"}</p>
      {mine && (
        <div className="mt-1 flex justify-center gap-6 text-sm font-semibold">
          {m.day === today && <button type="button" className="press min-h-11" onClick={() => { onGone(); takePhoto(); }}>Change photo</button>}
          <button type="button" disabled={busy} className="press min-h-11" onClick={() => { if (!sure) return setSure(true); void run(async () => { await removeMoment(m); say("Photo removed"); onGone(); }, "Couldn’t remove it. Try again?"); }}>{sure ? "Yes, remove it" : "Remove"}</button>
        </div>
      )}
    </article>
  );
}
