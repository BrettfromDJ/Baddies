"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { CalendarDays, CircleCheck, MessageCircle, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { isInstalled, listenForInstall } from "@/lib/device";
import { matchBar, useSkin, watchBar } from "@/lib/skin";
import { api, useApp, type Tab } from "@/lib/store";
import asterOff from "@/charms/aster-lilac.webp";
import bubbleOff from "@/charms/bubble-lilac.webp";
import calendarOff from "@/charms/calendar-lilac.webp";
import heartOff from "@/charms/heart-lilac.webp";
import { Mark } from "./art";
import { CHARMS } from "./charm/kit";
import { CharmCircle } from "./charm/circle";
import { CheerLands, useNewCheer } from "./charm/moments";
import { CharmProgress } from "./charm/progress";
import { CharmToday } from "./charm/today";
import { Charms } from "./charms";
import { Chat } from "./chat";
import { Garden, openGarden } from "./garden";
import { Moments } from "./moments";
import { Planted } from "./planted";
import { CircleTab } from "./circle";
import { FindCircle, NewProfile, savedInvite, saveInvite, Welcome } from "./onboarding";
import { Progress } from "./progress";
import { Recap } from "./recap";
import { Settings } from "./settings";
import { Today } from "./today";
import { Button, cx } from "./ui";
import { WelcomeToCircle } from "./welcome";

const TABS: { id: Tab; label: string; icon: typeof Users }[] = [
  { id: "today", label: "Today", icon: CircleCheck },
  { id: "circle", label: "Circle", icon: Users },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "progress", label: "Progress", icon: CalendarDays },
];

const TAB_CHARM: Record<Tab, [on: { src: string }, off: { src: string }]> = { today: [CHARMS.aster, asterOff], circle: [CHARMS.heart, heartOff], chat: [CHARMS.bubble, bubbleOff], progress: [CHARMS.calendar, calendarOff] };

export function App({ invite: fromLink = "" }: { invite?: string }) {
  const status = useApp((s) => s.status);
  const circleId = useApp((s) => s.circle?.id);
  const charm = useSkin((s) => s.skin) === "charm";
  const [recap, setRecap] = useState(false);
  const [settings, setSettings] = useState(false);
  const [joined, setJoined] = useState(false);
  const [invite, setInvite] = useState(fromLink);

  useEffect(() => {
    if (fromLink) saveInvite(fromLink.toUpperCase());
    setInvite(savedInvite());
    const { start, refresh, tick, setTab } = useApp.getState();

    const follow = (url: string) => {
      const q = new URL(url, location.origin).searchParams;
      const tab = TABS.find((t) => t.id === q.get("tab"));
      if (tab) setTab(tab.id);
      if (q.get("recap")) setRecap(true);
      if (q.get("garden")) openGarden();
    };
    follow(location.href);
    if (location.search) history.replaceState(null, "", location.pathname);
    useSkin.getState().load();
    void start();

    const stopInstall = listenForInstall();
    const awake = () => { if (!document.hidden) { tick(); const s = useApp.getState().status; if (s !== "loading" && s !== "signedOut") void refresh(); } };
    const onMessage = (e: MessageEvent) => { if (typeof e.data?.open === "string") follow(e.data.open); };
    document.addEventListener("visibilitychange", awake);
    addEventListener("online", awake);
    const timer = setInterval(tick, 30_000);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
      navigator.serviceWorker.addEventListener("message", onMessage);
    }

    // Phones slide the keyboard over the page. Shrink the app to what’s still visible instead.
    const vv = window.visualViewport;
    let full = vv?.height ?? 0, open = false;
    const fit = () => {
      if (!vv) return;
      const el = document.documentElement;
      const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "") && !document.activeElement?.closest("[data-vaul-drawer]");
      // Compare with the height before typing: some phones shrink innerHeight along with the keyboard.
      if (!typing) full = Math.max(vv.height, innerHeight);
      const was = open;
      open = typing && full - vv.height > 120;
      el.toggleAttribute("data-keyboard", open);
      el.style.setProperty("--vv-height", `${vv.height}px`);
      // iPhones also push the whole page up to reveal the field. It already fits, so put the page back.
      if ((open || was) && (scrollY || vv.offsetTop)) scrollTo(0, 0);
      el.style.setProperty("--vv-top", `${vv.offsetTop}px`);
      if (open && !was) document.activeElement?.scrollIntoView({ block: "nearest" });
    };
    const left = () => setTimeout(fit, 60);
    document.addEventListener("focusout", left);
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    return () => {
      stopInstall();
      document.removeEventListener("visibilitychange", awake);
      removeEventListener("online", awake);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
      clearInterval(timer);
      document.removeEventListener("focusout", left);
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
    };
  }, [fromLink]);

  // Live updates from the rest of the circle, gathered up so a burst causes one reload.
  useEffect(() => {
    if (!circleId) return;
    let t: ReturnType<typeof setTimeout>;
    const stop = api().subscribe(circleId, () => { clearTimeout(t); t = setTimeout(() => void useApp.getState().refresh(), 350); });
    return () => { clearTimeout(t); stop(); };
  }, [circleId]);

  useEffect(matchBar, [status]);
  useEffect(watchBar, []);

  // Signing out from the You panel leaves it open, and it would block whatever the next person sees.
  useEffect(() => { if (status !== "ready") { setSettings(false); setRecap(false); } }, [status]);

  // Someone already in a circle opened an invite link.
  useEffect(() => {
    if (status !== "ready" || !savedInvite()) return;
    const { circle, say } = useApp.getState();
    // An app added from an invite opens at that invite every time, so stay quiet there.
    if (savedInvite() !== circle!.invite_code && !isInstalled()) say(`You’re already in ${circle!.name}`);
    saveInvite("");
    if (location.pathname !== "/") history.replaceState(null, "", "/");
  }, [status]);

  return (
    <MotionConfig reducedMotion="user">
      <main className="frame">
        {status === "loading" && <div className="grid h-full place-items-center bg-paper"><Mark size={84} petal="var(--pink)" /></div>}
        {status === "failed" && <div className="grid h-full place-items-center bg-paper px-8 text-center"><div><p className="display title">Can&rsquo;t connect right now</p><p className="mb-5 mt-2 text-soft">Check your internet and try again.</p><Button onClick={() => { useApp.setState({ status: "loading" }); void useApp.getState().refresh(); }}>Try again</Button></div></div>}
        {status === "signedOut" && <Welcome invite={invite} />}
        {status === "needsProfile" && <NewProfile />}
        {status === "needsCircle" && <FindCircle invite={invite} onJoined={() => setJoined(true)} />}
        {status === "ready" && (
          <>
            <Tabs openRecap={() => setRecap(true)} openSettings={() => setSettings(true)} />
            <Settings open={settings} onClose={() => setSettings(false)} />
            <AnimatePresence>{joined && <WelcomeToCircle onClose={() => setJoined(false)} />}</AnimatePresence>
            {charm && !recap && !joined && <Cheered />}
            <Garden />
            <Moments />
            {!recap && !joined && <Charms />}
            <AnimatePresence>{recap && <Recap onClose={() => setRecap(false)} />}</AnimatePresence>
          </>
        )}
      </main>
      <Toast />
    </MotionConfig>
  );
}

function Cheered() {
  const [fresh, clear] = useNewCheer();
  return <AnimatePresence>{fresh && <CheerLands key={fresh.cheer.id} {...fresh} onClose={clear} onOpen={() => { clear(); useApp.getState().setTab("circle"); }} />}</AnimatePresence>;
}

function Tabs({ openRecap, openSettings }: { openRecap: () => void; openSettings: () => void }) {
  const { tab, setTab, messages, readUpTo, me } = useApp();
  const charm = useSkin((s) => s.skin) === "charm";
  const unread = messages.some((m) => m.user_id !== me!.id && m.created_at > readUpTo);
  useEffect(() => { matchBar(); return matchBar; }, [tab]);
  // Every tab stays in place, so each keeps its scroll position.
  const panel = (id: Tab) => ({ hidden: tab !== id, className: "absolute inset-0" });
  return (
    <>
      <div className="relative min-h-0 flex-1 bg-paper">
        <div {...panel("today")}>{charm ? <CharmToday openSettings={openSettings} openRecap={openRecap} /> : <Today openSettings={openSettings} openRecap={openRecap} />}</div>
        <div {...panel("circle")}>{charm ? <CharmCircle openRecap={openRecap} /> : <CircleTab openRecap={openRecap} />}</div>
        <div {...panel("chat")}><Chat active={tab === "chat"} /></div>
        <div {...panel("progress")}>{charm ? <CharmProgress /> : <Progress />}</div>
      </div>
      <Planted />
      <nav className="tabbar grid shrink-0 grid-cols-4 border-t border-line bg-paper pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5" aria-label="Main">
        {TABS.map(({ id, label, icon: Icon }) => {
          const on = tab === id;
          return (
            <button key={id} type="button" aria-current={on ? "page" : undefined} onClick={() => { if (on) document.querySelector("main .scroll-area:not([hidden] *)")?.scrollTo({ top: id === "chat" ? 1e9 : 0, behavior: "smooth" }); setTab(id); }}
              className={cx("press flex flex-col items-center gap-0.5 py-1 text-xs", on ? "font-semibold text-ink" : "font-medium text-soft")}>
              <span className={cx("relative grid h-8 w-14 place-items-center rounded-full transition-colors", on && "bg-pink")}>{charm ? <span className="tab-charm" data-on={on || undefined}>{/* eslint-disable @next/next/no-img-element */}<img src={TAB_CHARM[id][1].src} alt="" /><img src={TAB_CHARM[id][0].src} alt="" />{/* eslint-enable @next/next/no-img-element */}</span> : <Icon size={22} strokeWidth={on ? 2.4 : 1.8} />}{id === "chat" && unread && !on && <span className="absolute right-3 top-0.5 size-3 rounded-full bg-danger ring-2 ring-white"><span className="sr-only">New messages</span></span>}</span>
              {label}
            </button>
          );
        })}
      </nav>
    </>
  );
}

function Toast() {
  const toast = useApp((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => useApp.setState({ toast: null }), 3400);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-5 z-[70] flex justify-center" style={{ top: "calc(env(safe-area-inset-top) + 12px)" }}>
      <AnimatePresence>
        {toast && <motion.p key={toast.id} initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} transition={{ type: "spring", bounce: 0.2, duration: 0.45 }} className="absolute max-w-[420px] rounded-full bg-ink px-5 py-3 text-center text-sm font-semibold text-white shadow-lg">{toast.text}</motion.p>}
      </AnimatePresence>
    </div>
  );
}
