"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { coreDone } from "@/lib/goals";
import { matchBar, useSkin } from "@/lib/skin";
import { useApp } from "@/lib/store";
import { Photo } from "./art";
import { rise } from "./charm/fx";
import { Button, Choice, cx, RingAvatar } from "./ui";

const NOTES = ["So happy to be here!", "We’ve got this", "Cheering for you"];

/** Shown once, right after joining: who's here, and an easy first cheer. */
export function WelcomeToCircle({ onClose }: { onClose: () => void }) {
  useEffect(() => { matchBar(); return matchBar; }, []);
  const { me, circle, members, entries, today, cheer, say } = useApp();
  const others = members.filter((m) => m.id !== me!.id);
  const [to, setTo] = useState(others[0]?.id);
  const [note, setNote] = useState(NOTES[0]);
  const person = others.find((m) => m.id === to) ?? others[0];
  if (!person) return null;
  return createPortal(
    <motion.div data-top role="dialog" aria-modal aria-label={`Welcome to ${circle!.name}`} className="fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col bg-paper pt-[env(safe-area-inset-top)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ y: "100%" }} transition={{ type: "spring", bounce: 0, duration: 0.5 }}>
      <div className="scroll-area flex-1 px-4 pb-6 pt-2">
        <Photo of="hands" frame="side" dim={0.62} className="min-h-[clamp(150px,26dvh,210px)] rounded-[24px] p-5 text-on-photo">
          <h1 className="display hero relative break-words text-on-photo-title">Welcome to {circle!.name}</h1>
        </Photo>
        <h2 className="display title mt-7">Meet your circle</h2>
        <p className="mt-1 text-soft">Pick someone and send your first cheer.</p>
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
