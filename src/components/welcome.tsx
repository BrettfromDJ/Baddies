"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useApp } from "@/lib/store";
import { useStems } from "./circle";
import { Bouquet, useBar } from "./flower";
import { Button, Choice, TextButton } from "./ui";

const NOTES = ["So happy to be here!", "We’ve got this", "Cheering for you"];

/** Shown once, right after joining: who's here, and an easy first cheer. */
export function WelcomeToCircle({ onClose }: { onClose: () => void }) {
  const { me, circle, members, cheer, say } = useApp();
  const others = members.filter((m) => m.id !== me!.id), stems = useStems();
  const [to, setTo] = useState(others[0]?.id);
  const [note, setNote] = useState(NOTES[0]);
  const person = others.find((m) => m.id === to) ?? others[0];
  useBar("#e4efe3");
  if (!person) return null;
  return createPortal(
    <motion.div role="dialog" aria-modal aria-label={`Welcome to ${circle!.name}`} className="fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col bg-paper" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ y: "100%" }} transition={{ type: "spring", bounce: 0, duration: 0.5 }}>
      <div className="scroll-area flex-1 pb-6">
        <div className="overflow-hidden bg-leafy">
          <div className="under-bar px-6"><h1 className="display title break-words pt-1.5">Welcome to {circle!.name}</h1><p className="mt-1">Tap someone to send them your first flower.</p></div>
          <Bouquet people={stems.filter((s) => s.id !== me!.id)} picked={person.id} onPick={setTo} />
        </div>
        <div className="px-6 pt-6"><p className="mb-3 font-semibold">Add a note</p><Choice label="Note" value={note} onChange={setNote} options={NOTES.map((n) => ({ value: n, label: n }))} /></div>
      </div>
      <div className="flex flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-3">
        <Button onClick={() => { void cheer(person.id, "🌸", note); say(`Flower sent to ${person.name}`); onClose(); }}><span className="truncate">Send {person.name} a flower</span></Button>
        <TextButton onClick={onClose} className="mt-1 !text-soft">Maybe later</TextButton>
      </div>
    </motion.div>,
    document.body,
  );
}
