"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { coreDone } from "@/lib/goals";
import { matchBar, useSkin } from "@/lib/skin";
import { useApp } from "@/lib/store";
import { Bracelet } from "./bracelet";
import { burst, rise } from "./charm/fx";
import { Button, Choice, cx, RingAvatar } from "./ui";

const NOTES = ["So happy to be here!", "We’ve got this", "Cheering for you"];

/** Shown once, right after joining: your bracelet, then who's here and an easy first cheer. */
export function WelcomeToCircle({ onClose }: { onClose: () => void }) {
  useEffect(() => { matchBar(); return matchBar; }, []);
  const { me, circle, members, entries, today, cheer, say } = useApp();
  const others = members.filter((m) => m.id !== me!.id);
  const [to, setTo] = useState(others[0]?.id);
  const [note, setNote] = useState(NOTES[0]);
  const person = others.find((m) => m.id === to) ?? others[0];
  const [gift, setGift] = useState(true);
  if (gift) return createPortal(
    <motion.div data-top role="dialog" aria-modal aria-label={`Welcome to ${circle!.name}`} className="glow panel fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col pt-[env(safe-area-inset-top)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="px-5 pt-6"><h1 className="display hero break-words !text-ink">Welcome to {circle!.name}</h1></div>
      <motion.div className="flex min-h-0 flex-1 flex-col justify-center" initial={{ y: -260, scale: 0.7 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", bounce: 0.35, duration: 1.1 }} onAnimationComplete={() => { if (useSkin.getState().skin === "charm") burst({ x: innerWidth / 2, y: innerHeight * 0.46 }, { count: 20, power: 1.2 }); }}>
        <Bracelet name={circle!.name} charms={[]} paper={useSkin.getState().skin === "charm" ? "#cfaaf6" : "--cream"} className="h-[min(100%,340px)]" />
      </motion.div>
      <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <h2 className="display title !text-ink">This bracelet is yours</h2>
        <p className="mb-6 mt-2 text-[17px] font-medium">Everyone in your circle gets one. Each charm you earn hangs on it, and it lives on your Circle page.</p>
        <Button onClick={() => (person ? setGift(false) : onClose())}>{person ? "Put it on" : "Love it"}</Button>
      </div>
    </motion.div>,
    document.body,
  );
  if (!person) return null;
  return createPortal(
    <motion.div data-top role="dialog" aria-modal aria-label={`Welcome to ${circle!.name}`} className="fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col bg-paper pt-[env(safe-area-inset-top)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ y: "100%" }} transition={{ type: "spring", bounce: 0, duration: 0.5 }}>
      <div className="scroll-area flex-1 px-4 pb-6 pt-2">
        <h1 className="display hero mt-6">Meet your circle</h1>
        <p className="mt-2 text-soft">Pick someone and send your first cheer.</p>
        <div role="group" aria-label="Who to cheer" className="mt-4 grid grid-cols-4 gap-1">
          {others.map((m) => (
            <button key={m.id} type="button" aria-pressed={m.id === person.id} onClick={() => setTo(m.id)} className={cx("press flex min-w-0 flex-col items-center gap-1.5 rounded-[20px] px-1 py-2.5 transition-colors", m.id === person.id && "bg-pink-2")}>
              <RingAvatar id={m.id} name={m.name} color={m.color} done={coreDone(entries, m.id, today)} size={60} />
              <span className={cx("w-full truncate text-center text-sm", m.id === person.id && "font-semibold")}>{m.name}</span>
            </button>
          ))}
        </div>
        <p className="mb-2 mt-5 text-sm font-semibold">Add a note</p>
        <Choice label="Note" value={note} onChange={setNote} options={NOTES.map((n) => ({ value: n, label: n }))} />
      </div>
      <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-3">
        <Button kind="pink" onClick={() => { void cheer(person.id, "👏", note); say(`Sent to ${person.name} 👏`); if (useSkin.getState().skin === "charm") rise("👏"); onClose(); }}><span className="truncate">Cheer {person.name} on 👏</span></Button>
        <button type="button" onClick={onClose} className="mx-auto mt-1 block p-3 text-sm font-semibold text-soft">Maybe later</button>
      </div>
    </motion.div>,
    document.body,
  );
}
