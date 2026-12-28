"use client";

import { useEffect, useState } from "react";
import { APP_NAME, IS_DEMO } from "@/lib/config";
import { pushState, turnOnPush, type PushState } from "@/lib/device";
import { SKINS, useSkin, type Skin } from "@/lib/skin";
import { api, useApp } from "@/lib/store";
import { InstallSheet } from "./sheets";
import { PhotoPicker } from "./photo";
import { Button, ColorPicker, cx, Field, inputClass, Sheet, Switch, useAction } from "./ui";

export function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title="You"><Body onClose={onClose} /></Sheet>;
}

function Body({ onClose }: { onClose: () => void }) {
  const { me, circle, members, saveProfile, signOut, refresh, clear, say } = useApp();
  const { id: _, ...initial } = me!;
  const [p, setP] = useState(initial);
  const [push, setPush] = useState<PushState | null>(null);
  const [install, setInstall] = useState(false);
  const [sure, setSure] = useState<"" | "leave" | "delete">("");
  const [result, setResult] = useState("");
  const { busy, run } = useAction();
  useEffect(() => { pushState().then(setPush, () => setPush("unsupported")); }, []);
  const changed = JSON.stringify(p) !== JSON.stringify(initial);

  const enable = () => run(async () => {
    setResult("");
    let s: PushState;
    try { s = await turnOnPush(); } catch (e) {
      if (!IS_DEMO) setResult(`This phone couldn’t be set up (${(e as Error).message.slice(0, 120)}).`);
      throw e;
    }
    setPush(s);
    if (s !== "on") return say("Notifications are still off");
    const problem = await api().testPush();
    setResult(problem ? `The test didn’t send (${problem}).` : "Test sent. It should arrive in a few seconds.");
  }, IS_DEMO ? "Notifications turn on once the app is live." : "Couldn’t turn on notifications. Try again?");

  return (
    <div className="space-y-6">
      <PhotoPicker name={p.name} color={p.color} size={72}><div className="flex-1"><Field label="Your name"><input className={inputClass} value={p.name} maxLength={30} autoComplete="given-name" onChange={(e) => setP({ ...p, name: e.target.value })} /></Field></div></PhotoPicker>
      <ColorPicker value={p.color} onChange={(color) => setP({ ...p, color })} />

      <SkinPicker />

      <div className="rounded-3xl bg-cream p-4">
        <div className="flex items-center gap-3">
          <div className="flex-1"><p className="font-semibold">Evening nudge</p><p className="text-sm text-soft">Only if you still have goals left</p></div>
          <Switch label="Evening nudge" on={p.reminder_on} onChange={(reminder_on) => setP({ ...p, reminder_on })} />
        </div>
        {p.reminder_on && <label className="mt-3 flex items-center justify-between border-t border-ink/8 pt-3"><span>Remind me at</span><input type="time" required step={900} value={p.reminder_time} onChange={(e) => e.target.value && setP({ ...p, reminder_time: e.target.value })} className="h-11 rounded-xl bg-white px-3" /></label>}
        <div className="mt-3 border-t border-ink/8 pt-3">
          {push === "on" ? <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-leaf">Notifications are on for this phone</p><Button small kind="white" disabled={busy} onClick={() => void enable()}>Send a test</Button></div>
            : push === "blocked" ? <p className="text-sm text-soft">Notifications are blocked. Turn them on for {APP_NAME} in your phone&rsquo;s settings.</p>
            : push === "needsInstall" ? <Button small onClick={() => setInstall(true)}>Add to home screen to get notifications</Button>
            : push === "unsupported" ? <p className="text-sm text-soft">This browser can&rsquo;t show notifications.</p>
            : <Button small disabled={busy || !push} onClick={() => void enable()}>Turn on notifications</Button>}
          {result && <p role="status" className="mt-2 break-words text-sm text-soft">{result}</p>}
        </div>
      </div>

      <Button disabled={busy || !changed || !p.name.trim()} onClick={() => void run(async () => {
        await saveProfile({ ...p, name: p.name.trim(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
        say("Saved"); onClose();
      })}>Save changes</Button>

      <div className="divide-y divide-line border-t border-line font-semibold">
        <button type="button" className="block w-full py-4 text-left" onClick={() => void run(signOut)}>Sign out</button>
        <Confirm on={sure === "leave"} label={`Leave ${circle!.name}`} yes="Yes, leave the circle" text={members.length === 1 ? "You’re the only one here, so the circle will be deleted." : "Your own goals and history stay with you."} busy={busy} ask={() => setSure("leave")} cancel={() => setSure("")}
          go={() => void run(async () => { await api().leaveCircle(); onClose(); await refresh(); })} />
        <Confirm on={sure === "delete"} label="Delete my account" yes="Yes, delete everything" text="This removes your profile, goals, history and messages for good." busy={busy} danger ask={() => setSure("delete")} cancel={() => setSure("")}
          go={() => void run(async () => { await api().deleteAccount(); clear(); })} />
      </div>
      <InstallSheet open={install} onClose={() => setInstall(false)} />
    </div>
  );
}

/** Each look in miniature, drawn in its own colors. Tapping one wears it right away. */
const SWATCH: Record<Skin, { ground: string; top: string; card: string; dots: string[]; round: number }> = {
  charm: { ground: "#fff", top: "linear-gradient(#9cbcff, #cfa5f5 55%, #ff9ae6)", card: "#fff", dots: ["#ff7fd0", "#86b4ff", "#c08bff", "#ffe600"], round: 8 },
  original: { ground: "#faf8f5", top: "#8a7a6c", card: "#fff", dots: ["#f7b3cf", "#a9cdf0", "#cdb8ea", "#f6df7a"], round: 8 },
  boutique: { ground: "#ffe8dc", top: "#ff74ab", card: "#fff8f3", dots: ["#ff74ab", "#cfa4e0", "#f98a4b", "#a3b266"], round: 0 },
  groovy: { ground: "#fbe8d0", top: "#f04a00", card: "#fff6ea", dots: ["#ff74bc", "#f9b3e6", "#ff6a26", "#ffb04d"], round: 0 },
  bloomy: { ground: "#fffbb8", top: "#b06aff", card: "#fffeee", dots: ["#92d450", "#8fcbff", "#ffa63d", "#fbea2f"], round: 0 },
};
function SkinPicker() {
  const { skin, choose } = useSkin();
  return (
    <div>
      <p className="text-sm font-semibold">App look</p>
      <p className="mb-3 text-sm text-soft">Only changes this phone.</p>
      <div role="group" aria-label="App look" className="grid grid-cols-2 gap-3">
        {SKINS.map(({ id, name }) => {
          const w = SWATCH[id], on = skin === id;
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => choose(id)} className="press text-left first:col-span-2">
              <span aria-hidden className={cx("relative block h-24 overflow-hidden", on ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : "ring-1 ring-line")} style={{ background: w.ground, borderRadius: w.round * 2 }}>
                <span className="absolute" style={w.round ? { inset: "8px 8px auto", height: 44, borderRadius: w.round, background: w.top } : { inset: "0 0 auto", height: 50, background: w.top, mask: "linear-gradient(#000 0 0) top/100% calc(100% - 7px) no-repeat, radial-gradient(circle at 50% 0, #000 7px, #0000 7.5px) bottom/14px 7.5px round no-repeat" }} />
                <span className="absolute inset-x-3 bottom-3 flex h-10 items-center justify-center gap-1.5" style={{ background: w.card, borderRadius: id === "groovy" || id === "bloomy" ? 12 : w.round || 4, boxShadow: id === "bloomy" ? "none" : id === "groovy" ? "0 0 0 2px #ff9a2e" : w.round ? "0 1px 4px rgb(40 30 25 / .1)" : "3px 3px 0 #331512" }}>{w.dots.map((d) => <i key={d} className="size-3 rounded-full" style={{ background: d }} />)}</span>
              </span>
              <span className={cx("mt-2 block text-center text-sm", on ? "font-semibold" : "text-soft")}>{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Confirm({ on, label, yes, text, danger, busy, ask, cancel, go }: { on: boolean; label: string; yes: string; text: string; danger?: boolean; busy: boolean; ask: () => void; cancel: () => void; go: () => void }) {
  if (!on) return <button type="button" onClick={ask} className={cx("block w-full py-4 text-left", danger && "text-danger")}>{label}</button>;
  return (
    <div className="py-4"><p>{label}?</p><p className="mt-1 font-normal text-soft">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2"><Button small disabled={busy} onClick={go} className="!bg-danger !text-white">{yes}</Button><Button small kind="cream" onClick={cancel}>Cancel</Button></div></div>
  );
}
