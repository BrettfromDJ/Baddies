"use client";

import { ChevronRight, Settings2, UserPlus } from "lucide-react";
import { useState } from "react";
import { addDays, startOfWeek, timeAgo } from "@/lib/dates";
import { shareInvite } from "@/lib/device";
import { CORE, CORE_LABEL, coreDone, entryOf } from "@/lib/goals";
import { streak } from "@/lib/stats";
import { api, useApp } from "@/lib/store";
import type { Member } from "@/lib/types";
import { GOAL_COLOR, Photo } from "./art";
import { BraceletSection } from "./bracelet";
import { GardenCard } from "./garden";
import { PhotoWall } from "./moments";
import { CircleForm, MemberSheet, plural } from "./sheets";
import { Avatar, Button, Sheet, useAction } from "./ui";

/** What the Circle screen works out. Each layout draws it its own way. */
export function useCircle() {
  const { me, circle, members, entries, today } = useApp();
  const c = circle!;
  const owner = members.find((m) => m.id === me!.id)?.role === "owner";
  const total = members.reduce((n, m) => n + coreDone(entries, m.id, today), 0);
  const nameOf = (id: string, start = false) => (id === me!.id ? (start ? "You" : "you") : members.find((m) => m.id === id)?.name ?? "Someone");
  const lastWeek = addDays(startOfWeek(today), -7);
  const hasLastWeek = addDays(lastWeek, 6) >= c.start_date;
  return { c, owner, total, nameOf, hasLastWeek };
}

export function CircleTab({ openRecap }: { openRecap: () => void }) {
  const { me, members, entries, cheers, today, tab } = useApp();
  const { c, owner, total, nameOf, hasLastWeek } = useCircle();
  const [member, setMember] = useState<Member | null>(null);
  const [editing, setEditing] = useState(false);

  return (
    <div className="scroll-area h-full pb-8">
      <div className="page-top px-4 pt-2">
        <Photo top of="hands" dim={0.62} className="min-h-[212px] rounded-[24px] p-5 pb-[108px] text-on-photo">
          <header className="relative flex items-start justify-between gap-3">
            <h1 className="display hero min-w-0 break-words pt-0.5 text-on-photo-title">{c.name}</h1>
            <div className="flex gap-2">
              {owner && <button type="button" onClick={() => setEditing(true)} aria-label="Circle settings" className="press grid size-11 place-items-center rounded-full bg-white text-ink"><Settings2 size={19} /></button>}
              <button type="button" onClick={() => void shareInvite()} aria-label="Invite someone" className="press grid size-11 place-items-center rounded-full bg-white text-ink"><UserPlus size={19} /></button>
            </div>
          </header>
        </Photo>
      </div>

      <section className="page-card relative mx-6 -mt-[88px] rounded-[24px] bg-white px-5 pb-2 pt-5 shadow-[0_1px_2px_rgb(40_30_25/0.06),0_4px_16px_rgb(40_30_25/0.06)]" aria-label="Members">
        <h2 className="display title">{total} of {members.length * 4} goals done</h2>
        <p className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[13px] text-soft" aria-hidden>{CORE.map((g) => <span key={g} className="flex items-center gap-1.5"><i className="size-2.5 rounded-full" style={{ background: GOAL_COLOR[g] }} />{CORE_LABEL[g]}</span>)}</p>
        <ul className="mt-2">
          {[...members].sort((a, b) => Number(b.id === me!.id) - Number(a.id === me!.id)).map((m) => {
            const mine = m.id === me!.id, done = coreDone(entries, m.id, today), run = streak(entries, m.id, today);
            return (
              <li key={m.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                <Avatar id={m.id} name={m.name} color={m.color} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2"><span className="truncate font-semibold">{mine ? "You" : m.name}</span>{run > 1 && <span className="shrink-0 text-[13px] text-soft max-[360px]:hidden">{run} days in a row</span>}</p>
                  <span className="mt-1.5 flex max-w-40 gap-1" aria-hidden>{CORE.map((g) => <span key={g} className="h-2 flex-1 rounded-full transition-colors duration-500" style={{ background: entryOf(entries, m.id, today, g)?.done ? GOAL_COLOR[g] : "var(--cream-2)" }} />)}</span>
                  <span className="sr-only">{done} of 4 done today</span>
                </div>
                {!mine && <button type="button" onClick={() => setMember(m)} aria-label={`Cheer ${m.name}`} data-kind="cream" className="press h-11 shrink-0 rounded-full bg-cream px-4 text-sm font-semibold">Cheer</button>}
              </li>
            );
          })}
        </ul>
      </section>
      {members.length === 1 && (
        <div className="mx-4 mt-6 rounded-[24px] bg-butter p-5"><p className="display title">It&rsquo;s better with company</p><p className="mb-4 mt-1 text-soft">Send your invite and they&rsquo;ll show up here as they join.</p><Button small onClick={() => void shareInvite()}>Invite someone</Button></div>
      )}

      <GardenCard active={tab === "circle"} />
      <BraceletSection active={tab === "circle"} />
      <PhotoWall />

      <button type="button" onClick={openRecap} className="press mx-4 mt-8 block w-[calc(100%-32px)] text-left text-on-photo">
        <Photo of="friends" frame="side" dim={0.62} words="bottom" at="50% 88%" className="flex h-40 items-end justify-between gap-3 rounded-[24px] p-5">
          <span className="relative"><span className="display title block text-on-photo-title">{hasLastWeek ? "Last week in review" : "Your week so far"}</span><span className="mt-1 block text-sm font-semibold">A highlight for everyone</span></span>
          <span className="recap-go relative grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink"><ChevronRight size={20} /></span>
        </Photo>
      </button>

      <section className="px-4 pt-8" aria-label="Recent cheers">
        <h2 className="display title mb-3">Recent cheers</h2>
        {!cheers.length && <p className="text-soft">No cheers yet. Be the first to send one.</p>}
        <ul>
          {cheers.slice(0, 12).map((x) => {
            const from = members.find((m) => m.id === x.from_user);
            return (
              <li key={x.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                <Avatar id={from?.id} name={from?.name ?? "?"} color={from?.color ?? "olive"} size={38} />
                <div className="min-w-0 flex-1"><p><strong className="font-semibold">{nameOf(x.from_user, true)}</strong> cheered <strong className="font-semibold">{nameOf(x.to_user)}</strong> <span className="text-sm text-soft">{timeAgo(x.created_at)}</span></p>{x.note && <p className="mt-0.5 break-words">{x.note}</p>}</div>
                <span className="grid size-9 shrink-0 place-items-center text-[22px] leading-none">{x.emoji}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <MemberSheet member={member} onClose={() => setMember(null)} />
      <CircleSettings open={editing} onClose={() => setEditing(false)} />
    </div>
  );
}

export function CircleSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { circle, members, today, updateCircle, say } = useApp();
  const { busy, run } = useAction();
  return (
    <Sheet open={open} onClose={onClose} title="Your circle">
      <CircleForm initial={(({ id: _i, invite_code: _c, ...rest }) => rest)(circle!)} today={today} submit="Save changes" busy={busy}
        onSubmit={(d) => void run(async () => { await updateCircle(d); onClose(); say("Saved for everyone"); })} />
      <p className="mt-3 text-center text-sm text-soft">New targets start today. Past days don’t change.</p>
      {members.length > 1 && <Members busy={busy} run={run} />}
    </Sheet>
  );
}

function Members({ busy, run }: Pick<ReturnType<typeof useAction>, "busy" | "run">) {
  const { members, me, refresh, say } = useApp();
  const [sure, setSure] = useState("");
  return (
    <div className="mt-8"><h3 className="mb-1 text-sm font-semibold">{plural(members.length, "person", "people")}</h3>
      {members.filter((m) => m.id !== me!.id).map((m) => (
        <div key={m.id} className="flex items-center gap-3 border-b border-line py-1.5 last:border-0"><Avatar id={m.id} name={m.name} color={m.color} size={36} /><span className="flex-1 truncate">{m.name}</span>
          <button type="button" disabled={busy} className="min-h-11 px-2 text-sm font-semibold text-danger" onClick={() => {
            if (sure !== m.id) return setSure(m.id);
            void run(async () => { await api().removeMember(m.id); await refresh(); say(`${m.name} was removed`); });
          }}>{sure === m.id ? `Yes, remove ${m.name}` : "Remove"}</button></div>
      ))}
    </div>
  );
}
