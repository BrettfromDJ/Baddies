"use client";

import { ChevronRight, Settings2, UserPlus } from "lucide-react";
import { useState } from "react";
import { addDays, startOfWeek, timeAgo } from "@/lib/dates";
import { shareInvite } from "@/lib/device";
import { CORE, CORE_LABEL, coreDone, entryOf } from "@/lib/goals";
import { streak } from "@/lib/stats";
import { api, useApp } from "@/lib/store";
import type { Member } from "@/lib/types";
import { GOAL_COLOR, Photo, Stars } from "./art";
import { CircleForm, MemberSheet, plural } from "./sheets";
import { Avatar, Button, cx, RingAvatar, Sheet, useAction } from "./ui";

export function CircleTab({ openRecap }: { openRecap: () => void }) {
  const { me, circle, members, entries, cheers, today, updateCircle, say } = useApp();
  const [member, setMember] = useState<Member | null>(null);
  const [editing, setEditing] = useState(false);
  const { busy, run } = useAction();
  const c = circle!;
  const owner = members.find((m) => m.id === me!.id)?.role === "owner";
  const total = members.reduce((n, m) => n + coreDone(entries, m.id, today), 0);
  const nameOf = (id: string, start = false) => (id === me!.id ? (start ? "You" : "you") : members.find((m) => m.id === id)?.name ?? "Someone");
  const lastWeek = addDays(startOfWeek(today), -7);
  const hasLastWeek = addDays(lastWeek, 6) >= c.start_date;

  return (
    <div className="scroll-area h-full pb-8">
      <div className="px-3 pt-2">
        <Photo of="hands" dim={0.42} className="h-[clamp(290px,44dvh,360px)] rounded-[28px] p-5 text-white">
          <Stars at={[[80, 42, 22, "var(--butter-2)", 14], [7, 47, 15, "var(--pink)", -10], [88, 55, 12, "#fff", -8]]} />
          <header className="relative flex items-start justify-between gap-3">
            <h1 className="on-photo display min-w-0 break-words text-[clamp(36px,12vw,50px)] text-butter">{c.name}</h1>
            <div className="flex gap-2">
              {owner && <button type="button" onClick={() => setEditing(true)} aria-label="Circle settings" className="press grid size-11 place-items-center rounded-full bg-white text-ink"><Settings2 size={19} /></button>}
              <button type="button" onClick={() => void shareInvite()} aria-label="Invite someone" className="press grid size-11 place-items-center rounded-full bg-white text-ink"><UserPlus size={19} /></button>
            </div>
          </header>
        </Photo>
      </div>

      <section className="relative mx-5 -mt-24 rounded-[24px] bg-white p-5 shadow-[0_8px_30px_rgb(70_50_40/0.14)]" aria-label="Today together">
        <div className="flex items-end justify-between gap-3">
          <p className="display text-[56px] tabular-nums">{total}<span className="text-soft/60"> of {members.length * 4}</span></p>
          <p className="script pb-1 text-[34px]">together</p>
        </div>
        <p className="mt-1.5 text-sm text-soft">goals done today across {members.length === 1 ? "your circle" : `the ${members.length} of you`}</p>
        <div className="mt-4 space-y-2" aria-hidden>
          {CORE.map((g) => (
            <div key={g} className="flex items-center gap-3">
              <span className="w-16 text-[13px] font-semibold">{CORE_LABEL[g]}</span>
              <span className="flex flex-1 gap-1.5">
                {members.map((m) => <span key={m.id} className="h-6 flex-1 rounded-full transition-colors duration-500" style={{ background: entryOf(entries, m.id, today, g)?.done ? GOAL_COLOR[g] : "var(--cream)" }} />)}
              </span>
            </div>
          ))}
          <div className="flex items-center gap-3 pt-0.5"><span className="w-16" /><span className="flex flex-1 gap-1.5">{members.map((m) => <span key={m.id} className="w-0 flex-1 truncate text-center text-xs text-soft">{m.id === me!.id ? "You" : m.name}</span>)}</span></div>
        </div>
      </section>

      <section className="px-5 pt-7" aria-label="Members">
        <h2 className="display mb-1.5 text-[30px]">Cheer someone on</h2>
        {members.length === 1 && (
          <div className="mt-3 rounded-[22px] bg-butter p-5"><p className="display text-[26px]">It&rsquo;s better with company</p><p className="mb-4 mt-1 text-soft">Send your invite and they&rsquo;ll show up here as they join.</p><Button small onClick={() => void shareInvite()}>Invite someone</Button></div>
        )}
        <ul>
          {members.filter((m) => m.id !== me!.id).map((m) => {
            const done = coreDone(entries, m.id, today), run = streak(entries, m.id, today);
            return (
              <li key={m.id} className="flex items-center gap-3.5 border-b border-line py-3 last:border-0">
                <RingAvatar name={m.name} color={m.color} done={done} size={58} />
                <div className="min-w-0 flex-1"><p className="as-typed truncate text-[19px]">{m.name}</p><p className="mt-0.5 text-sm text-soft">{done === 4 ? "Closed the day" : `${done} of 4 today`}</p>{run > 1 && <p className="text-sm text-soft">{run} days in a row</p>}</div>
                <button type="button" onClick={() => setMember(m)} aria-label={`Cheer ${m.name}`} className={cx("press h-10 rounded-full px-5 text-sm font-semibold", done === 4 ? "bg-pink" : "bg-cream")}>Cheer</button>
              </li>
            );
          })}
        </ul>
      </section>

      <button type="button" onClick={openRecap} className="press mx-3 mt-6 block w-[calc(100%-24px)] text-left text-white">
        <Photo of="friends" dim={0.42} words="bottom" at="50% 88%" className="flex h-44 items-end justify-between gap-3 rounded-[28px] p-5">
          <Stars at={[[82, 14, 24, "var(--butter-2)", 12], [70, 24, 13, "#fff", -10]]} />
          <span className="on-photo relative"><span className="display block text-[34px] text-butter">{hasLastWeek ? "Last week," : "Your week"}</span><span className="script block text-[42px]">{hasLastWeek ? "together" : "so far"}</span><span className="mt-1 block text-sm font-semibold">Highlights for everyone in the circle</span></span>
          <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink"><ChevronRight size={20} /></span>
        </Photo>
      </button>

      <section className="px-5 pt-7" aria-label="Recent cheers">
        <h2 className="display mb-3 text-[30px]">Recent cheers</h2>
        {!cheers.length && <p className="text-soft">No cheers yet. Be the first to send one.</p>}
        <ul className="space-y-2.5">
          {cheers.slice(0, 20).map((x) => {
            const from = members.find((m) => m.id === x.from_user);
            return (
              <li key={x.id} className="flex gap-3 rounded-[22px] bg-white p-4 shadow-[inset_0_0_0_1px_var(--line)]">
                <Avatar name={from?.name ?? "?"} color={from?.color ?? "olive"} size={38} />
                <div className="min-w-0 flex-1"><p><strong className="font-semibold">{nameOf(x.from_user, true)}</strong> cheered <strong className="font-semibold">{nameOf(x.to_user)}</strong> <span className="text-sm text-soft">{timeAgo(x.created_at)}</span></p>{x.note && <p className="mt-0.5 break-words">{x.note}</p>}</div>
                <span className="text-[26px] leading-none">{x.emoji}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <MemberSheet member={member} onClose={() => setMember(null)} />
      <Sheet open={editing} onClose={() => setEditing(false)} title="Your circle">
        <CircleForm initial={(({ id: _i, invite_code: _c, ...rest }) => rest)(c)} today={today} submit="Save changes" busy={busy}
          onSubmit={(d) => void run(async () => { await updateCircle(d); setEditing(false); say("Saved for everyone"); })} />
        <p className="mt-3 text-center text-sm text-soft">New targets apply from now on. Past days stay as they were.</p>
        {members.length > 1 && <Members busy={busy} run={run} />}
      </Sheet>
    </div>
  );
}

function Members({ busy, run }: Pick<ReturnType<typeof useAction>, "busy" | "run">) {
  const { members, me, refresh, say } = useApp();
  const [sure, setSure] = useState("");
  return (
    <div className="mt-7"><h3 className="mb-1 text-sm font-semibold">{plural(members.length, "person", "people")}</h3>
      {members.filter((m) => m.id !== me!.id).map((m) => (
        <div key={m.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0"><Avatar name={m.name} color={m.color} size={36} /><span className="flex-1 truncate">{m.name}</span>
          <button type="button" disabled={busy} className="p-2 text-sm font-semibold text-danger" onClick={() => {
            if (sure !== m.id) return setSure(m.id);
            void run(async () => { await api().removeMember(m.id); await refresh(); say(`${m.name} was removed`); });
          }}>{sure === m.id ? `Yes, remove ${m.name}` : "Remove"}</button></div>
      ))}
    </div>
  );
}
