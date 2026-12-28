"use client";

import { Minus, Plus, Share, SquarePlus } from "lucide-react";
import { useEffect, useState } from "react";
import { APP_NAME } from "@/lib/config";
import { addDays } from "@/lib/dates";
import { canPromptInstall, isIOS, promptInstall } from "@/lib/device";
import { CORE, CORE_LABEL, coreDone, entryOf, personalCard, type GoalCard } from "@/lib/goals";
import { streak } from "@/lib/stats";
import { useApp } from "@/lib/store";
import type { CircleDraft, Goal, Member } from "@/lib/types";
import { colorOf, dayOf, Flower, FULL, onePetal, petalsOf } from "./flower";
import { Button, Choice, cx, Field, inputClass, rowClass, Sheet, Stepper, Switch, TextButton } from "./ui";

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** "Eating, water and reading" */
const names = (gs: string[]) => { const s = gs.length > 1 ? `${gs.slice(0, -1).join(", ")} and ${gs.at(-1)}` : gs[0]; return s[0].toUpperCase() + s.slice(1).toLowerCase(); };

/** Someone’s day, and a way to cheer them on. */
export function MemberSheet({ member, onClose }: { member: Member | null; onClose: () => void }) {
  // Keep the last person on screen while the sheet slides away.
  const [shown, setShown] = useState(member);
  useEffect(() => { if (member) setShown(member); }, [member]);
  return (
    <Sheet open={member !== null} onClose={onClose} title={shown?.name ?? ""} hideTitle ground={shown ? colorOf(shown.color).t : undefined}>
      {shown && <MemberBody key={shown.id} m={shown} onClose={onClose} />}
    </Sheet>
  );
}

function MemberBody({ m, onClose }: { m: Member; onClose: () => void }) {
  const { entries, today, goals, circle, me, cheer, say } = useApp();
  const [note, setNote] = useState("");
  const done = coreDone(entries, m.id, today), run = streak(entries, m.id, today), tone = colorOf(m.color);
  const did = CORE.filter((g) => entryOf(entries, m.id, today, g)?.done).map((g) => CORE_LABEL[g]), left = CORE.filter((g) => !entryOf(entries, m.id, today, g)?.done).map((g) => CORE_LABEL[g]);
  const extra = goals.filter((g) => g.user_id === m.id && g.shared && !g.archived).map(personalCard);
  return (
    <>
      <div className="mx-auto aspect-square h-[clamp(160px,32dvh,270px)]"><Flower petals={petalsOf(entries, m.id, today, circle!)} tone={tone} empty="rgb(255 255 255 / .72)" size="100%" detail /></div>
      <h2 className="display title mt-6" aria-hidden>{dayOf(m.name, done)}</h2>
      <p className="mt-1.5">{done === 4 ? "All four goals done" : done === 0 ? "A flower might help" : `${names(did)} done. ${names(left)} to go`}.{run > 1 && ` ${run} days in a row.`}</p>
      {extra.map((c) => <p key={c.key} className="mt-3 flex justify-between gap-3 border-t border-ink/12 pt-3"><span>{c.title}</span><span>{entryOf(entries, m.id, today, c.key)?.done ? "Done" : "Not yet"}</span></p>)}
      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white pl-4"><Flower petals={FULL} tone={colorOf(me!.color)} size={30} /><input className="h-14 min-w-0 flex-1 rounded-2xl bg-transparent pr-4 outline-none placeholder:text-soft" placeholder="Add a note, if you like" maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" /></div>
      <Button className="mt-3" onClick={() => { void cheer(m.id, "🌸", note.trim()); say(`Flower sent to ${m.name}`); onClose(); }}><span className="truncate">Send {m.name} a flower</span></Button>
    </>
  );
}

/** Fine control for goals that count up, like water. */
export function CountSheet({ card, onClose }: { card: GoalCard | null; onClose: () => void }) {
  const { entries, me, day, setValue } = useApp();
  const [shown, setShown] = useState(card);
  useEffect(() => { if (card) setShown(card); }, [card]);
  if (!shown || !me) return null;
  const value = entryOf(entries, me.id, day, shown.key)?.value ?? 0;
  const quick = shown.core === "water" ? [8, 16, 24, 32] : [1, 2, 5].map((n) => n * shown.step);
  const tone = colorOf(me.color);
  return (
    <Sheet open={card !== null} onClose={onClose} title={shown.core === "water" ? "Water" : shown.title} ground={tone.t}>
      <div className="flex items-end justify-between gap-4">
        <div><p className="display text-[84px] !leading-[0.95] tabular-nums" aria-live="polite">{value}</p><p className="mt-2">of {shown.target} {shown.unit}{value >= shown.target ? ", done for the day" : `, ${+(shown.target - value).toFixed(2)} to go`}</p></div>
        {shown.core && <Flower petals={onePetal(shown.core, Math.min(1, value / shown.target))} tone={tone} empty="rgb(255 255 255 / .72)" size={132} detail />}
      </div>
      <div className="mt-7 flex gap-2">
        <button type="button" aria-label={`Take away ${shown.step}`} disabled={value === 0} onClick={() => setValue(shown, value - shown.step)} className="press grid h-14 flex-1 place-items-center rounded-full bg-white"><Minus size={24} strokeWidth={1.8} /></button>
        {quick.map((n) => <button key={n} type="button" onClick={() => setValue(shown, value + n)} className="press h-14 min-w-0 flex-1 rounded-full bg-ink font-semibold text-white">+{n}</button>)}
      </div>
      <TextButton className="mx-auto mt-2 block" onClick={() => setValue(shown, 0)}>Start over</TextButton>
    </Sheet>
  );
}

/** Add or edit a personal goal. */
export function GoalSheet({ goal, open, onClose }: { goal: Goal | null; open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title={goal ? "Edit goal" : "A goal of your own"}><GoalForm key={goal?.id ?? "new"} goal={goal} onClose={onClose} /></Sheet>;
}

function GoalForm({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const { me, saveGoal } = useApp();
  const [g, setG] = useState<Goal>(goal ?? { id: crypto.randomUUID(), user_id: me!.id, title: "", emoji: "🌼", target: 1, unit: "", step: 1, shared: false, archived: false });
  const [counts, setCounts] = useState(g.target !== 1 || g.unit !== "");
  const put = (p: Partial<Goal>) => setG((x) => ({ ...x, ...p }));
  const target = counts ? g.target : 1;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!g.title.trim() || !(target > 0)) return;
    void saveGoal({ ...g, title: g.title.trim(), target, unit: counts ? g.unit.trim() : "", step: Math.min(counts ? g.step : 1, target) || 1 });
    onClose();
  };
  return (
    <form onSubmit={save} className="space-y-5">
      <Field label="What’s the goal?"><input className={inputClass} value={g.title} maxLength={60} onChange={(e) => put({ title: e.target.value })} placeholder="Journal before bed" /></Field>
      <Choice label="How to track it" value={counts ? 1 : 0} onChange={(v) => { setCounts(v === 1); if (v === 1 && g.target === 1) put({ target: 10 }); }} options={[{ value: 0, label: "Check it off" }, { value: 1, label: "Count up to a number" }]} />
      {counts && (
        <div className="grid grid-cols-3 gap-2">
          <Field label="Target"><input className={inputClass} type="number" inputMode="decimal" min="0.1" max="100000" step="any" value={g.target || ""} onChange={(e) => put({ target: Number(e.target.value) })} /></Field>
          <Field label="Unit"><input className={inputClass} value={g.unit} maxLength={16} placeholder="min" onChange={(e) => put({ unit: e.target.value })} /></Field>
          <Field label="Each tap"><input className={inputClass} type="number" inputMode="decimal" min="0.1" step="any" value={g.step || ""} onChange={(e) => put({ step: Number(e.target.value) })} /></Field>
        </div>
      )}
      <div className="flex items-center gap-3 border-y border-line py-4">
        <div className="flex-1"><p>Share with my circle</p><p className="text-[15px] text-soft">{g.shared ? "They can see it and cheer you on." : "Private. Only you can see it."}</p></div>
        <Switch label="Share with my circle" on={g.shared} onChange={(shared) => put({ shared })} />
      </div>
      <Button type="submit" disabled={!g.title.trim()}>{goal ? "Save" : "Add goal"}</Button>
      {goal && <button type="button" className="mx-auto !mt-2 block p-3 font-semibold text-danger" onClick={() => { void saveGoal({ ...goal, archived: true }); onClose(); }}>Remove this goal</button>}
    </form>
  );
}

/** The circle’s name, challenge length and shared targets. Used when creating and when editing. */
export function CircleForm({ initial, today, submit, busy, onSubmit }: { initial: CircleDraft; today: string; submit: string; busy: boolean; onSubmit: (c: CircleDraft) => void }) {
  const [c, setC] = useState(initial);
  const put = (p: Partial<CircleDraft>) => setC((x) => ({ ...x, ...p }));
  const tomorrow = addDays(today, 1);
  const starts = [...(c.start_date === today || c.start_date === tomorrow ? [] : [{ value: c.start_date, label: `Keep ${new Date(`${c.start_date}T12:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` }]), { value: today, label: "Today" }, { value: tomorrow, label: "Tomorrow" }];
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); if (c.name.trim() && c.eat_goal.trim()) onSubmit({ ...c, name: c.name.trim(), eat_goal: c.eat_goal.trim() }); }}>
      <Field label="Circle name"><input className={inputClass} value={c.name} maxLength={40} placeholder="The Sunday Table" onChange={(e) => put({ name: e.target.value })} /></Field>
      <div><p className="mb-2 text-[15px] font-semibold">How long?</p><Choice label="How long" value={c.length_days} onChange={(length_days) => put({ length_days })} options={[{ value: 21, label: "21 days" }, { value: 30, label: "30 days" }, { value: 75, label: "75 days" }, { value: null, label: "Ongoing" }]} /></div>
      <div><p className="mb-2 text-[15px] font-semibold">Day 1 is</p><Choice label="Day 1" value={c.start_date} onChange={(start_date) => put({ start_date })} options={starts} /></div>
      <div>
        <p className="mb-2 text-[15px] font-semibold">Everyone&rsquo;s daily goals</p>
        <div className="border-t border-line pt-1">
          <label className="block py-2.5"><span className="mb-1.5 block">Eating</span><input className="h-14 w-full rounded-2xl bg-white px-4 shadow-[inset_0_0_0_1px_var(--line)] outline-none focus:ring-2 focus:ring-ink" value={c.eat_goal} maxLength={60} onChange={(e) => put({ eat_goal: e.target.value })} /></label>
          <Stepper label="Water" unit="oz" step={8} min={8} max={296} value={c.water_oz} onChange={(water_oz) => put({ water_oz })} />
          <Stepper label="Workout" unit="min" step={5} min={5} max={300} value={c.workout_min} onChange={(workout_min) => put({ workout_min })} />
          <Stepper label="Reading" unit={c.read_pages === 1 ? "page" : "pages"} step={c.read_pages < 10 ? 1 : 5} min={1} max={500} value={c.read_pages} onChange={(read_pages) => put({ read_pages })} />
        </div>
      </div>
      <Button type="submit" disabled={busy || !c.name.trim() || !c.eat_goal.trim()}>{submit}</Button>
    </form>
  );
}

export function InstallSteps({ ios }: { ios: boolean }) {
  const steps = ios
    ? [{ icon: <Share size={24} strokeWidth={1.8} />, text: "Tap Share", more: "Don’t see it? Tap the ••• button first." }, { icon: <SquarePlus size={24} strokeWidth={1.8} />, text: "Choose Add to Home Screen", more: "You may need to scroll down a little." }, { icon: <Plus size={24} strokeWidth={1.8} />, text: "Tap Add, then open it from there", more: "Look for the pink flower." }]
    : [{ icon: <span className="text-xl leading-none">⋮</span>, text: "Open your browser’s menu", more: "" }, { icon: <SquarePlus size={24} strokeWidth={1.8} />, text: "Choose Add to Home screen or Install", more: "" }];
  return (
    <ol className="border-b border-line">
      {steps.map((s) => <li key={s.text} className={cx(rowClass, "py-3.5")}><span className="grid size-9 shrink-0 place-items-center">{s.icon}</span><span><span className="block font-semibold">{s.text}</span>{s.more && <span className="block text-[15px] text-soft">{s.more}</span>}</span></li>)}
    </ol>
  );
}

/** How to put the app on a home screen. Apple doesn’t let a site do it for you. */
export function InstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open && typeof navigator === "undefined") return null;
  const ios = open && isIOS();
  return (
    <Sheet open={open} onClose={onClose} title={`Put ${APP_NAME} on your home screen`}>
      <p className="text-soft">It opens full screen like any other app, and it&rsquo;s how you get cheers and reminders on your phone.</p>
      {open && canPromptInstall() ? <Button className="mt-5" onClick={() => { void promptInstall(); onClose(); }}>Add it now</Button> : <div className="mt-5"><InstallSteps ios={ios} /></div>}
      {ios && <p className="mt-4 text-[15px] text-soft">You&rsquo;ll sign in once more the first time you open it there.</p>}
    </Sheet>
  );
}
