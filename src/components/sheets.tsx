"use client";

import { Check, Lock, Minus, Plus, Share, SquarePlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { APP_NAME } from "@/lib/config";
import { addDays } from "@/lib/dates";
import { canPromptInstall, isIOS, promptInstall } from "@/lib/device";
import { CORE, CORE_LABEL, coreDone, entryOf, personalCard, type GoalCard } from "@/lib/goals";
import { streak } from "@/lib/stats";
import { useApp } from "@/lib/store";
import type { CircleDraft, Goal, Member } from "@/lib/types";
import { useSkin } from "@/lib/skin";
import { GOAL_COLOR, Photo } from "./art";
import { burst, rise } from "./charm/fx";
import { Liquid } from "./charm/toy";
import { TheirCharms } from "./charms";
import { Button, Choice, cx, Field, inputClass, RingAvatar, Sheet, Stepper, Switch } from "./ui";

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const CHEERS = ["👏", "⭐", "💪", "🔥", "❤️", "🎉"];

/** Someone’s day, and a way to cheer them on. */
export function MemberSheet({ member, onClose }: { member: Member | null; onClose: () => void }) {
  // Keep the last person on screen while the sheet slides away.
  const [shown, setShown] = useState(member);
  useEffect(() => { if (member) setShown(member); }, [member]);
  return (
    <Sheet open={member !== null} onClose={onClose} title={shown?.name ?? ""} hideTitle>
      {shown && <MemberBody key={shown.id} m={shown} onClose={onClose} />}
    </Sheet>
  );
}

function MemberBody({ m, onClose }: { m: Member; onClose: () => void }) {
  const { entries, today, goals, cheer, say } = useApp();
  const charm = useSkin((s) => s.skin) === "charm";
  const [emoji, setEmoji] = useState(CHEERS[0]);
  const [note, setNote] = useState("");
  const done = coreDone(entries, m.id, today);
  const run = streak(entries, m.id, today);
  const extra = goals.filter((g) => g.user_id === m.id && g.shared && !g.archived).map(personalCard);
  return (
    <>
      <div className="flex flex-col items-center text-center">
        <RingAvatar id={m.id} name={m.name} color={m.color} done={done} size={92} />
        <h2 className="display title mt-3" aria-hidden>{m.name}</h2>
        <p className="mt-1 text-soft">{done === 4 ? "Closed the day" : `${done} of 4 today`}{run > 0 && `, ${run}-day streak`}</p>
      </div>
      <ul className="mt-6 grid grid-cols-4 gap-2.5">
        {CORE.map((g) => {
          const ok = entryOf(entries, m.id, today, g)?.done;
          return (
            <li key={g} className={cx("relative text-center text-[13px]", ok ? "font-semibold" : "font-medium text-soft")}>
              <Photo of={g} dim={0} className={cx("aspect-square w-full rounded-[18px]", !ok && "opacity-45 grayscale")} />
              {ok && <span className="absolute -right-1 -top-1.5 grid size-7 place-items-center rounded-full ring-2 ring-paper" style={{ background: GOAL_COLOR[g] }}><Check size={14} strokeWidth={3.4} /></span>}
              <span className="mt-1.5 block">{CORE_LABEL[g]}</span>
              <span className="sr-only">{ok ? "done" : "not yet"}</span>
            </li>
          );
        })}
      </ul>
      {extra.map((c) => (
        <p key={c.key} className="mt-2 flex items-center gap-2 rounded-2xl bg-cream px-4 py-3"><span>{c.emoji}</span><span className="flex-1">{c.title}</span><span className="text-sm text-soft">{entryOf(entries, m.id, today, c.key)?.done ? "Done" : "Not yet"}</span></p>
      ))}
      <TheirCharms user={m.id} />
      <div className="mt-6 flex justify-between gap-2" role="group" aria-label="Pick a cheer">
        {CHEERS.map((c) => (
          <button key={c} type="button" aria-label={c} aria-pressed={c === emoji} onClick={(e) => { setEmoji(c); if (charm) burst(e.currentTarget, { emoji: c, count: 7, power: 0.8 }); }} className={cx("press grid aspect-square min-w-0 max-w-13 flex-1 place-items-center rounded-full text-[clamp(20px,6.4vw,26px)]", c === emoji ? "bg-pink" : "bg-white")}>{c}</button>
        ))}
      </div>
      <input className={cx(inputClass, "mt-4")} placeholder="Add a note, if you like" maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
      <Button kind="pink" className="mt-3" onClick={() => { void cheer(m.id, emoji, note.trim()); say(`Sent to ${m.name} ${emoji}`); if (charm) rise(emoji); onClose(); }}>Cheer {m.name} on</Button>
    </>
  );
}

/** Fine control for goals that count up, like water. */
export function CountSheet({ card, onClose }: { card: GoalCard | null; onClose: () => void }) {
  const { entries, me, day, setValue } = useApp();
  const charm = useSkin((s) => s.skin) === "charm";
  const [shown, setShown] = useState(card);
  useEffect(() => { if (card) setShown(card); }, [card]);
  if (!shown || !me) return null;
  const value = entryOf(entries, me.id, day, shown.key)?.value ?? 0;
  const quick = shown.core === "water" ? [8, 16, 24, 32] : [1, 2, 5].map((n) => n * shown.step);
  return (
    <Sheet open={card !== null} onClose={onClose} title={shown.core === "water" ? "Water" : shown.title}>
      {(() => {
        const text = <>
          <p className="big-number display text-[64px] !leading-none tabular-nums" aria-live="polite">{value}</p>
          <p className="font-semibold">of {shown.target} {shown.unit}{value >= shown.target ? ", done for the day" : `, ${shown.target - value} to go`}</p>
          <span aria-hidden className="mt-4 block h-2 overflow-hidden rounded-full bg-white/40"><span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, (value / shown.target) * 100)}%`, background: shown.core ? GOAL_COLOR[shown.core] : "var(--ink)" }} /></span>
        </>;
        return shown.core ? <Photo of={shown.core} frame="side" dim={0.64} words="bottom" className="flex h-60 flex-col justify-end rounded-[24px] p-5 text-on-photo">{charm && shown.core === "water" && <Liquid level={value / shown.target} />}{text}</Photo>
          : <div className="flex h-64 flex-col justify-end rounded-[24px] bg-butter p-5"><span className="mb-auto text-5xl">{shown.emoji}</span>{text}</div>;
      })()}
      <div className="mt-4 flex gap-2">
        <button type="button" aria-label={`Take away ${shown.step}`} disabled={value === 0} onClick={() => setValue(shown, value - shown.step)} className="press grid h-13 flex-1 place-items-center rounded-full bg-cream-2"><Minus size={20} /></button>
        <>
          {quick.map((n) => <button key={n} type="button" onClick={(e) => { setValue(shown, value + n); if (charm) burst(e.currentTarget, { emoji: shown.core === "water" ? "💧" : shown.emoji, count: 4 + Math.min(8, n / 4), power: 0.85 }); }} className="press h-13 min-w-0 flex-1 rounded-full bg-ink font-semibold text-white">+{n}</button>)}
        </>
      </div>
      <button type="button" className="mx-auto mt-2 block p-3 text-sm font-semibold text-soft" onClick={() => setValue(shown, 0)}>Start over</button>
    </Sheet>
  );
}

const EMOJI = ["🌼", "🧘‍♀️", "🙏", "✍️", "😴", "💊", "🧴", "🪥", "📵", "🐶", "🥦", "🍬", "🎨", "🎹", "🧹", "💰", "☎️", "🌿"];

/** Add or edit a personal goal. */
export function GoalSheet({ goal, open, onClose }: { goal: Goal | null; open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title={goal ? "Edit goal" : "A goal of your own"}><GoalForm key={goal?.id ?? "new"} goal={goal} onClose={onClose} /></Sheet>;
}

function GoalForm({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const { me, saveGoal } = useApp();
  const [g, setG] = useState<Goal>(goal ?? { id: crypto.randomUUID(), user_id: me!.id, title: "", emoji: EMOJI[0], target: 1, unit: "", step: 1, shared: false, archived: false });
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
      <div role="group" aria-label="Icon" className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 py-1">
        {EMOJI.map((e) => <button key={e} type="button" aria-label={e} aria-pressed={g.emoji === e} onClick={() => put({ emoji: e })} className={cx("press grid size-12 shrink-0 place-items-center rounded-2xl text-2xl", g.emoji === e ? "bg-white ring-2 ring-inset ring-ink" : "bg-cream")}>{e}</button>)}
      </div>
      <Choice label="How to track it" value={counts ? 1 : 0} onChange={(v) => { setCounts(v === 1); if (v === 1 && g.target === 1) put({ target: 10 }); }} options={[{ value: 0, label: "Check it off" }, { value: 1, label: "Count up to a number" }]} />
      {counts && (
        <div className="grid grid-cols-3 gap-2">
          <Field label="Target"><input className={inputClass} type="number" inputMode="decimal" min="0.1" max="100000" step="any" value={g.target || ""} onChange={(e) => put({ target: Number(e.target.value) })} /></Field>
          <Field label="Unit"><input className={inputClass} value={g.unit} maxLength={16} placeholder="min" onChange={(e) => put({ unit: e.target.value })} /></Field>
          <Field label="Each tap"><input className={inputClass} type="number" inputMode="decimal" min="0.1" step="any" value={g.step || ""} onChange={(e) => put({ step: Number(e.target.value) })} /></Field>
        </div>
      )}
      <div className="flex items-center gap-3 rounded-2xl bg-cream p-4">
        {g.shared ? <Users size={20} /> : <Lock size={20} />}
        <div className="flex-1"><p className="font-semibold">Share with my circle</p><p className="text-sm text-soft">{g.shared ? "They can see this goal and cheer you on." : "Private. Only you can see it."}</p></div>
        <Switch label="Share with my circle" on={g.shared} onChange={(shared) => put({ shared })} />
      </div>
      <Button type="submit" disabled={!g.title.trim()}>{goal ? "Save" : "Add goal"}</Button>
      {goal && <button type="button" className="mx-auto !mt-2 block p-3 text-sm font-semibold text-danger" onClick={() => { void saveGoal({ ...goal, archived: true }); onClose(); }}>Remove this goal</button>}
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
      <div><p className="mb-2 text-sm font-semibold">How long?</p><Choice label="How long" value={c.length_days} onChange={(length_days) => put({ length_days })} options={[{ value: 21, label: "21 days" }, { value: 30, label: "30 days" }, { value: 75, label: "75 days" }, { value: null, label: "Ongoing" }]} /></div>
      <div><p className="mb-2 text-sm font-semibold">Day 1 is</p><Choice label="Day 1" value={c.start_date} onChange={(start_date) => put({ start_date })} options={starts} /></div>
      <div>
        <p className="mb-2 text-sm font-semibold">Everyone&rsquo;s daily goals</p>
        <div className="rounded-3xl bg-cream px-4 py-2">
          <label className="block py-2.5"><span className="mb-1.5 block font-semibold">Eating</span><input className="h-12 w-full rounded-xl bg-white px-3 outline-none focus:ring-2 focus:ring-ink" value={c.eat_goal} maxLength={60} onChange={(e) => put({ eat_goal: e.target.value })} /></label>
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
    ? [{ icon: <Share size={20} />, text: "Tap Share", more: "Don’t see it? Tap the ••• button first." }, { icon: <SquarePlus size={20} />, text: "Choose Add to Home Screen", more: "You may need to scroll down a little." }, { icon: <Plus size={20} />, text: "Tap Add, then open it from there", more: "Look for the yellow flower." }]
    : [{ icon: <span className="text-xl leading-none">⋮</span>, text: "Open your browser’s menu", more: "" }, { icon: <SquarePlus size={20} />, text: "Choose Add to Home screen or Install", more: "" }];
  return (
    <ol className="space-y-2">
      {steps.map((s) => <li key={s.text} className="flex items-center gap-4 rounded-[20px] bg-cream p-3 pr-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white">{s.icon}</span><span><span className="block font-semibold">{s.text}</span>{s.more && <span className="block text-sm text-soft">{s.more}</span>}</span></li>)}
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
      {ios && <p className="mt-4 text-sm text-soft">You&rsquo;ll sign in once more the first time you open it there.</p>}
    </Sheet>
  );
}
