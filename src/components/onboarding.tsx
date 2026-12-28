"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { APP_NAME, IS_DEMO } from "@/lib/config";
import { isInstalled, isIOS } from "@/lib/device";
import { matchBar, useSkin } from "@/lib/skin";
import { api, useApp } from "@/lib/store";
import { Mark, Photo } from "./art";
import { Big, Charm, Strip } from "./charm/kit";
import { CircleForm, InstallSteps } from "./sheets";
import { PhotoPicker } from "./photo";
import { Button, ColorPicker, COLORS, cx, Field, inputClass, useAction } from "./ui";

const INVITE = "baddies-invite";
export const savedInvite = () => { try { return localStorage.getItem(INVITE) ?? ""; } catch { return ""; } };
export const saveInvite = (c: string) => { try { if (c) localStorage.setItem(INVITE, c); else localStorage.removeItem(INVITE); } catch { /* private mode: they can type the code */ } };

function Screen({ title, text, back, children }: { title: string; text?: ReactNode; back?: () => void; children: ReactNode }) {
  return (
    <div className="scroll-area h-full bg-paper px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-4">
      {back ? <button type="button" onClick={back} aria-label="Back" className="press -ml-2 mb-5 grid size-11 place-items-center"><ArrowLeft size={22} /></button> : <div className="mb-6 pt-1"><Mark size={56} petal="var(--pink)" /></div>}
      <h1 className="display hero">{title}</h1>
      {text && <p className="mt-3 text-base text-soft">{text}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function Welcome({ invite }: { invite: string }) {
  const [step, setStep] = useState<"hello" | "install" | "email" | "code">("hello");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [circle, setCircle] = useState<string | null>(null);
  const charm = useSkin((s) => s.skin) === "charm";
  const { busy, run } = useAction();
  const { refresh, say } = useApp();
  useEffect(() => { if (invite) api().peekCircle(invite).then(setCircle, () => {}); }, [invite]);

  useEffect(matchBar, [step]);

  const sendCode = () => run(() => api().sendCode(email.trim().toLowerCase()), "Couldn’t send a code. Check the email address, or wait a minute and try again.");
  const verify = async (c: string) => {
    const ok = await run(() => api().verifyCode(email.trim().toLowerCase(), c), "That code didn’t work. Check it, or send a new one.");
    if (ok) await refresh(); else setCode("");
  };

  const start = () => setStep(isIOS() && !isInstalled() ? "install" : "email");
  const pitch = circle ? "You’ve been invited to share daily goals and cheer each other on." : `${APP_NAME} is for you and the people you love. Four daily goals, a few of your own, and someone always cheering.`;
  if (step === "hello" && charm)
    return (
      <div data-top className="glow scroll-area flex h-full flex-col [margin-top:calc(env(safe-area-inset-top)*-1)]">
        <div className="flex min-h-0 flex-1 flex-col pt-[calc(env(safe-area-inset-top)+16px)]">
          <div className="grid min-h-[150px] flex-1 place-items-center overflow-hidden px-3"><Charm of="bracelet" className="hello-float max-h-[min(100%,340px)] w-[108%] max-w-none object-contain" /></div>
          <div className="px-3"><Big text="BLOOM" delay={0.2} /></div>
        </div>
        <Strip news={["Eat well", "Drink your water", "Move a little", "Read a few pages", "Cheer each other on"]} />
        <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-6">
          <h1 className="display hero break-words !text-ink">{circle ? `Come join ${circle}` : "Good days, kept together"}</h1>
          <p className="mb-6 mt-3 text-[17px] font-medium">{pitch}</p>
          <Button onClick={start}>{circle ? "Accept invite" : "Get started"}</Button>
        </div>
      </div>
    );
  if (step === "hello")
    return (
      <Photo top of="friends" frame="wide" dim={0.56} at="50% 100%" className="flex h-full flex-col justify-between text-on-photo [margin-top:calc(env(safe-area-inset-top)*-1)]">
        <div className="relative px-5 pt-[calc(env(safe-area-inset-top)+36px)]">
          <h1 className="display break-words text-on-photo-title text-[clamp(36px,11.4vw,46px)]">{circle ? `Come join ${circle}` : "Good days, kept together"}</h1>
        </div>
        <div className="on-shade relative bg-linear-to-t from-[rgb(45_30_20/0.85)] to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-24">
          <p className="mb-5 text-[17px] font-medium">{pitch}</p>
          <Button kind="white" onClick={start}>{circle ? "Accept invite" : "Get started"}</Button>
        </div>
      </Photo>
    );
  // An iPhone's home screen app starts signed out, so add it first and sign in once, over there.
  if (step === "install")
    return (
      <Screen title="First, add it to your home screen" text="It opens like any other app, and it’s how cheers and reminders reach your phone. You’ll sign in there." back={() => setStep("hello")}>
        <InstallSteps ios />
        {invite && <p className="mt-5 text-center text-sm text-soft">Your invite comes with you. If you’re ever asked, the code is <strong className="whitespace-nowrap font-semibold tracking-wide text-ink">{invite}</strong>.</p>}
        <button type="button" className="mx-auto mt-3 block p-3 text-sm font-semibold text-soft" onClick={() => setStep("email")}>Sign in here instead</button>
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
      <button type="button" disabled={busy} className="mx-auto mt-3 block p-3 font-semibold" onClick={() => void sendCode().then((ok) => ok && say("New code sent"))}>Send a new code</button>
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
        <PhotoPicker name={name} color={color} size={112} center />
        <Field label="Your name"><input className={inputClass} value={name} maxLength={30} autoFocus autoComplete="given-name" onChange={(e) => setName(e.target.value)} placeholder="First name" /></Field>
        <div><p className="mb-3 text-sm font-semibold">Pick a color</p><ColorPicker value={color} onChange={setColor} /></div>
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
          onSubmit={(c) => void run(async () => { await api().createCircle(c); onJoined(); await finish(); })} />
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
      <div className="space-y-3">
        <button type="button" onClick={() => setStep("join")} className="press block w-full text-left text-on-photo"><Photo of="hands" frame="side" dim={0.62} words="bottom" className="flex h-44 flex-col justify-end rounded-[24px] p-5"><span className="display title block text-on-photo-title">I have an invite</span><span className="mt-1 block text-sm font-semibold">Join a circle with a code</span></Photo></button>
        <button type="button" onClick={() => setStep("create")} className="press block w-full text-left text-on-photo"><Photo of="desk" frame="side" dim={0.62} words="bottom" className="flex h-44 flex-col justify-end rounded-[24px] p-5"><span className="display title block text-on-photo-title">Start a new circle</span><span className="mt-1 block text-sm font-semibold">Set the goals, then invite everyone</span></Photo></button>
      </div>
      <button type="button" className="mx-auto mt-6 block p-3 text-sm font-semibold text-soft" onClick={() => void run(signOut)}>Sign out</button>
    </Screen>
  );
}
