"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { APP_NAME, IS_DEMO } from "@/lib/config";
import { api, useApp } from "@/lib/store";
import { Mark, Photo, Stars } from "./art";
import { CircleForm } from "./sheets";
import { Avatar, Button, ColorPicker, COLORS, cx, Field, inputClass, useAction } from "./ui";

const INVITE = "baddies-invite";
export const savedInvite = () => { try { return localStorage.getItem(INVITE) ?? ""; } catch { return ""; } };
export const saveInvite = (c: string) => { try { if (c) localStorage.setItem(INVITE, c); else localStorage.removeItem(INVITE); } catch { /* private mode: they can type the code */ } };

function Screen({ title, text, back, children }: { title: string; text?: ReactNode; back?: () => void; children: ReactNode }) {
  return (
    <div className="scroll-area h-full px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4">
      {back ? <button type="button" onClick={back} aria-label="Back" className="press -ml-2 mb-5 grid size-11 place-items-center"><ArrowLeft size={22} /></button> : <div className="mb-6 pt-1"><Mark size={56} petal="#f7b3cf" /></div>}
      <h1 className="display text-[46px]">{title}</h1>
      {text && <p className="mt-3 text-soft">{text}</p>}
      <div className="mt-7">{children}</div>
    </div>
  );
}

export function Welcome({ invite }: { invite: string }) {
  const [step, setStep] = useState<"hello" | "email" | "code">("hello");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [circle, setCircle] = useState<string | null>(null);
  const { busy, run } = useAction();
  const { refresh, say } = useApp();
  useEffect(() => { if (invite) api().peekCircle(invite).then(setCircle, () => {}); }, [invite]);

  const sendCode = () => run(() => api().sendCode(email.trim().toLowerCase()), "Couldn't send a code. Check the email address, or wait a minute and try again.");
  const verify = async (c: string) => {
    const ok = await run(() => api().verifyCode(email.trim().toLowerCase(), c), "That code didn't work. Check it, or send a new one.");
    if (ok) await refresh(); else setCode("");
  };

  if (step === "hello")
    return (
      <Photo of="friends" dim={0.24} at="50% 100%" className="flex h-full flex-col justify-between text-white [margin-top:calc(env(safe-area-inset-top)*-1)]">
        <Stars at={[[80, 9, 30, "var(--butter-2)", 12], [68, 15, 15, "#fff", -10], [6, 45, 20, "var(--pink)", -12], [88, 47, 13, "#fff", 9]]} />
        <div className="on-photo relative px-6 pt-[calc(env(safe-area-inset-top)+36px)]">
          <h1>{circle ? <><span className="display block text-[clamp(48px,15vw,68px)]">come join</span><span className="display block break-words text-[clamp(48px,15vw,68px)] text-butter">{circle}</span></>
            : <><span className="display block text-[clamp(68px,21.5vw,96px)] text-butter">Good days,</span><span className="display mt-1 block text-[clamp(44px,13.5vw,60px)]"> kept together</span></>}</h1>
        </div>
        <div className="relative bg-linear-to-t from-[rgb(45_30_20/0.85)] to-transparent px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-24">
          <p className="on-photo mb-5 text-[17px] font-semibold">{circle ? "You've been invited to share daily goals and cheer each other on." : `${APP_NAME} is for you and the people you love. Four daily goals, a few of your own, and someone always cheering.`}</p>
          <Button kind="white" onClick={() => setStep("email")}>{circle ? "Accept invite" : "Get started"}</Button>
        </div>
      </Photo>
    );
  if (step === "email")
    return (
      <Screen title="What's your email?" text="We'll send a 6-digit code. No password to remember." back={() => setStep("hello")}>
        <form onSubmit={(e) => { e.preventDefault(); void sendCode().then((ok) => ok && setStep("code")); }} className="space-y-4">
          <input className={inputClass} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required autoFocus aria-label="Email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" disabled={busy || !email.trim()}>{busy ? "Sending" : "Send code"}</Button>
        </form>
      </Screen>
    );
  return (
    <Screen title="Check your email" text={<>We sent a code to <strong className="break-words font-semibold text-ink">{email}</strong>.{IS_DEMO && " This is a demo, so any 6 digits will work."}</>} back={() => { setStep("email"); setCode(""); }}>
      <input className={cx(inputClass, "display h-18 text-center !text-[38px] tracking-[0.2em]")} inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} aria-label="6-digit code" placeholder="000000" disabled={busy} value={code}
        onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); setCode(v); if (v.length === 6) void verify(v); }} />
      <button type="button" disabled={busy} className="mx-auto mt-5 block p-2 font-semibold text-blue" onClick={() => void sendCode().then((ok) => ok && say("New code sent"))}>Send a new code</button>
    </Screen>
  );
}

export function NewProfile() {
  const { saveProfile } = useApp();
  const [name, setName] = useState("");
  const [color, setColor] = useState(() => Object.keys(COLORS)[Math.floor(Math.random() * 6)]);
  const { busy, run } = useAction();
  return (
    <Screen title="Nice to meet you" text="This is how your circle will see you.">
      <form className="space-y-7" onSubmit={(e) => { e.preventDefault(); void run(() => saveProfile({ name: name.trim(), color, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, reminder_on: true, reminder_time: "19:30" })); }}>
        <div className="flex justify-center py-1"><Avatar name={name || "?"} color={color} size={112} /></div>
        <Field label="Your name"><input className={inputClass} value={name} maxLength={30} autoFocus autoComplete="given-name" onChange={(e) => setName(e.target.value)} placeholder="First name" /></Field>
        <div><p className="mb-3 text-sm font-semibold">Pick a color</p><ColorPicker value={color} onChange={setColor} /></div>
        <Button type="submit" disabled={busy || !name.trim()}>Continue</Button>
      </form>
    </Screen>
  );
}

export function FindCircle({ invite }: { invite: string }) {
  const { today, refresh, signOut } = useApp();
  const [step, setStep] = useState<"choose" | "join" | "create">(invite ? "join" : "choose");
  const [code, setCode] = useState(invite);
  const { busy, run } = useAction();
  const finish = async () => { saveInvite(""); history.replaceState(null, "", "/"); await refresh(); };

  if (step === "create")
    return (
      <Screen title="Start a circle" text="You can change any of this later." back={() => setStep("choose")}>
        <CircleForm initial={{ name: "", start_date: today, length_days: 75, eat_goal: "Eat clean", water_oz: 80, workout_min: 45, read_pages: 10 }} today={today} submit="Create circle" busy={busy}
          onSubmit={(c) => void run(async () => { await api().createCircle(c); await finish(); })} />
      </Screen>
    );
  if (step === "join")
    return (
      <Screen title="Join your circle" text="Enter the code from your invite." back={() => setStep("choose")}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api().joinCircle(code); await finish(); }, "We couldn't find that code. Double-check it with whoever invited you."); }}>
          <input className={cx(inputClass, "display h-18 text-center !text-[34px] uppercase tracking-[0.12em]")} value={code} maxLength={8} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} aria-label="Invite code" placeholder="ABCD2345" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
          <Button type="submit" disabled={busy || code.length < 8}>{busy ? "Joining" : "Join"}</Button>
        </form>
      </Screen>
    );
  return (
    <Screen title="Find your people" text="A circle shares four daily goals: eating, water, a workout and reading.">
      <div className="space-y-3">
        <button type="button" onClick={() => setStep("join")} className="press block w-full text-left text-white"><Photo of="hands" dim={0.5} words="bottom" className="on-photo flex h-48 flex-col justify-end rounded-[28px] p-5"><span className="display block text-[36px] text-butter">I have an invite</span><span className="mt-1.5 block font-semibold">Join a circle with a code</span></Photo></button>
        <button type="button" onClick={() => setStep("create")} className="press block w-full text-left text-white"><Photo of="desk" dim={0.5} words="bottom" className="on-photo flex h-48 flex-col justify-end rounded-[28px] p-5"><span className="display block text-[36px] text-butter">Start a new circle</span><span className="mt-1.5 block font-semibold">Set the goals, then invite everyone</span></Photo></button>
      </div>
      <button type="button" className="mx-auto mt-8 block p-2 text-sm font-semibold text-soft" onClick={() => void run(signOut)}>Sign out</button>
    </Screen>
  );
}
