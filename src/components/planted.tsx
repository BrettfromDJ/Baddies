"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CORE, CORE_LABEL, entryOf } from "@/lib/goals";
import { useSkin } from "@/lib/skin";
import { useApp } from "@/lib/store";
import type { CoreGoal } from "@/lib/types";
import { Flower, openGarden } from "./garden";
import { takePhoto, useMyPhoto, usePhotosOn } from "./moments";

/** After a goal is finished: the flower it planted, and a quick way to add the day’s photo. */
export function Planted() {
  const { me, entries, today } = useApp();
  const charm = useSkin((s) => s.skin) === "charm";
  const photosOn = usePhotosOn(), mine = useMyPhoto();
  const photo = photosOn && !mine;
  const done = CORE.filter((g) => entryOf(entries, me!.id, today, g)?.done).join();
  const was = useRef({ today, done });
  const [show, setShow] = useState<CoreGoal | null>(null);
  useEffect(() => {
    const before = was.current;
    was.current = { today, done };
    if (before.today !== today) return;
    const now = done ? (done.split(",") as CoreGoal[]) : [];
    const added = now.find((g) => !before.done.split(",").includes(g));
    // Only for something just tapped here, not a change arriving from another phone. The Charm look has its own finale for the fourth.
    if (added && Date.now() - Date.parse(entryOf(entries, me!.id, today, added)!.updated_at) < 5000 && !(charm && now.length === 4)) setShow(added);
    else if (!added || now.length === 4) setShow(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, today]);
  useEffect(() => { if (!show) return; const t = setTimeout(() => setShow(null), 8000); return () => clearTimeout(t); }, [show]);
  return (
    <div className="pointer-events-none relative z-20 h-0" role="status">
      <AnimatePresence>
        {show && (
          <motion.div key={show} className="pointer-events-auto absolute inset-x-3 bottom-3 flex items-center gap-1 rounded-[20px] bg-white py-1.5 pl-1.5 pr-0 shadow-[0_6px_28px_rgb(80_30_160/0.24)]" initial={{ y: 120, scale: 0.9 }} animate={{ y: 0, scale: 1 }} exit={{ y: 120, opacity: 0 }} transition={{ type: "spring", bounce: 0.4, duration: 0.7, delay: 0.5 }}>
            <motion.span className="block w-14 shrink-0 origin-bottom" initial={{ scale: 0.1 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.6, duration: 0.9, delay: 0.85 }}><Flower kind={show} className="w-full" /></motion.span>
            <div className="min-w-0 flex-1 pr-1 leading-snug"><strong className="block font-semibold">{CORE_LABEL[show]} planted</strong><span className="text-sm text-soft">{photo ? "Got a photo?" : "It’s in your garden"}</span></div>
            <button type="button" className="pill press shrink-0" onClick={() => { setShow(null); if (photo) takePhoto(); else openGarden(); }}>{photo ? "Add photo" : "See it"}</button>
            <button type="button" aria-label="Dismiss" onClick={() => setShow(null)} className="press grid size-11 shrink-0 place-items-center text-soft"><X size={17} /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
