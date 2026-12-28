"use client";

import { ArrowLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { APP_NAME, IS_DEMO } from "@/lib/config";
import { isInstalled, isIOS } from "@/lib/device";
import { api, useApp } from "@/lib/store";
import { Avatar, COLORS, Flower, FULL, useBar } from "./flower";
import { CircleForm, InstallSteps } from "./sheets";
import { Button, ColorPicker, cx, Field, inputClass, rowClass, TextButton, useAction } from "./ui";

const INVITE = "baddies-invite";
export const savedInvite = () => { try { return localStorage.getItem(INVITE) ?? ""; } catch { return ""; } };
export const saveInvite = (c: string) => { try { if (c) localStorage.setItem(INVITE, c); else localStorage.removeItem(INVITE); } catch { /* private mode: they can type the code */ } };

function Screen({ title, text, back, children }: { title: string; text?: ReactNode; back?: () => void; children: ReactNode }) {
  return (
    <div className="scroll-area under-bar h-full px-6 pb-[calc(env(safe-area-inset-bottom)+24px)]">
      {back ? <button type="button" onClick={back} aria-label="Back" className="press -ml-3 mb-4 grid size-11 place-items-center"><ArrowLeft size={24} strokeWidth={1.8} /></button> : <div className="mb-6 pt-2"><Flower petals={FULL} tone={COLORS.pink} size={52} /></div>}
      <h1 className="display title">{title}</h1>
      {text && <p className="mt-1.5 text-soft">{text}</p>}
      <div className="mt-7">{children}</div>
    </div>
  );
}

export function Welcome({ invite }: { invite: string }) {
  const [step, setStep] = useState<"hello" | "install" | "email" | "code">("hello");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [circle, setCircle] = useState<string | null>(null);
  const { busy, run } = useAction();
  const { refresh, say } = useApp();
  useBar("#f4a51c", step === "hello");
  useEffect(() => { if (invite) api().peekCircle(invite).then(setCircle, () => {}); }, [invite]);

  const sendCode = () => run(() => api().sendCode(email.trim().toLowerCase()), "Couldn’t send a code. Check the email address, or wait a minute and try again.");
  const verify = async (c: string) => {
    const ok = await run(() => api().verifyCode(email.trim().toLowerCase(), c), "That code didn’t work. Check it, or send a new one.");
    if (ok) await refresh(); else setCode("");
  };

  if (step === "hello")
    return (
      <div className="relative isolate flex h-full flex-col overflow-hidden" style={{ background: COLORS.gold.a }}>
        <div aria-hidden className="absolute inset-0 -z-10">
          <motion.div initial={{ scale: 0.6, rotate: -50 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", bounce: 0.2, duration: 1.4 }} className="absolute -left-[42%] -top-[22dvh] aspect-square w-[140%] max-w-[66dvh]"><Flower petals={FULL} tone={COLORS.pink} size="100%" detail turn={22} /></motion.div>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.25, duration: 1.1, delay: 0.25 }} className="absolute -right-[22%] top-[29dvh] aspect-square w-[72%] max-w-[36dvh]"><Flower petals={FULL} tone={{ ...COLORS.gold, a: "#fff1d2" }} size="100%" detail turn={60} /></motion.div>
        </div>
        <div className="mt-auto px-6 pb-[calc(env(safe-area-inset-bottom)+24px)]">
          <h1 className="display hero break-words">{circle ? `Come join ${circle}` : "Four goals a day, with your people"}</h1>
          <p className="mb-6 mt-3">{circle ? "Share your daily goals and cheer each other on." : "You’re a flower. Every goal you finish fills a petal, and everyone in your circle sees you bloom."}</p>
          <Button onClick={() => setStep(isIOS() && !isInstalled() ? "install" : "email")}>{circle ? "Accept invite" : "Get started"}</Button>
        </div>
      </div>
    );
  // An iPhone's home screen app starts signed out, so add it first and sign in once, over there.
  if (step === "install")
    return (
      <Screen title="First, add it to your home screen" text="It opens like any other app, and it’s how cheers and reminders reach your phone. You’ll sign in there." back={() => setStep("hello")}>
        <InstallSteps ios />
        {invite && <p className="mt-5 text-[15px] text-soft">Your invite comes with you. If you’re ever asked, the code is <strong className="whitespace-nowrap font-semibold tracking-wide text-ink">{invite}</strong>.</p>}
        <TextButton className="mt-3" onClick={() => setStep("email")}>Sign in here instead</TextButton>
      </Screen>
    );
  if (step === "email")
    return (
      <Screen title="What’s your email?" text="We’ll send a 6-digit code. No password to remember." back={() => setStep("hello")}>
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
      <TextButton disabled={busy} className="mt-3" onClick={() => void sendCode().then((ok) => ok && say("New code sent"))}>Send a new code</TextButton>
    </Screen>
  );
}

export function NewProfile() {
  const { saveProfile } = useApp();
  const [name, setName] = useState("");
  const [color, setColor] = useState(() => Object.keys(COLORS)[Math.floor(Math.random() * 7)]);
  const { busy, run } = useAction();
  return (
    <Screen title="Pick your flower" text="This is how your circle will see you.">
      <form className="space-y-7" onSubmit={(e) => { e.preventDefault(); void run(() => saveProfile({ name: name.trim(), color, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, reminder_on: true, reminder_time: "19:30" })); }}>
        <div className="flex justify-center py-1"><Avatar name={name || "?"} color={color} size={148} /></div>
        <Field label="Your name"><input className={inputClass} value={name} maxLength={30} autoFocus autoComplete="given-name" onChange={(e) => setName(e.target.value)} placeholder="First name" /></Field>
        <ColorPicker value={color} onChange={setColor} />
        <Button type="submit" disabled={busy || !name.trim()}>Continue</Button>
      </form>
    </Screen>
  );
}

export function FindCircle({ invite, onJoined }: { invite: string; onJoined: () => void }) {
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
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api().joinCircle(code); onJoined(); await finish(); }, "We couldn’t find that code. Double-check it with whoever invited you."); }}>
          <input className={cx(inputClass, "display h-18 text-center !text-[34px] uppercase tracking-[0.12em]")} value={code} maxLength={8} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} aria-label="Invite code" placeholder="ABCD2345" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
          <Button type="submit" disabled={busy || code.length < 8}>{busy ? "Joining" : "Join"}</Button>
        </form>
      </Screen>
    );
  return (
    <Screen title="Find your people" text="A circle shares four daily goals: eating, water, a workout and reading.">
      {([["join", "I have an invite", "Join a circle with a code"], ["create", "Start a new circle", "Set the goals, then invite everyone"]] as const).map(([to, title, text]) => (
        <button key={to} type="button" onClick={() => setStep(to)} className={cx(rowClass, "press w-full py-4 text-left")}><span className="flex-1"><span className="block font-semibold">{title}</span><span className="block text-soft">{text}</span></span><ChevronRight size={22} strokeWidth={1.8} /></button>
      ))}
      <div className="border-t border-line pt-3"><TextButton className="!text-soft" onClick={() => void run(signOut)}>Sign out</TextButton></div>
    </Screen>
  );
}
