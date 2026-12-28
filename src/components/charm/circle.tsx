"use client";

import { Settings2, UserPlus } from "lucide-react";
import { useState } from "react";
import { timeAgo } from "@/lib/dates";
import { shareInvite } from "@/lib/device";
import { CORE, coreDone, entryOf } from "@/lib/goals";
import { streak } from "@/lib/stats";
import { useApp } from "@/lib/store";
import type { Member } from "@/lib/types";
import { CircleSettings, useCircle } from "../circle";
import { GardenCard } from "../garden";
import { PhotoWall } from "../moments";
import { MemberSheet } from "../sheets";
import { Avatar } from "../ui";
import { Big, GoalCharm } from "./kit";
import { Feature } from "./today";
import { Spin } from "./toy";

export function CharmCircle({ openRecap }: { openRecap: () => void }) {
  const { me, members, entries, cheers, today, tab } = useApp();
  const { c, owner, total, nameOf, hasLastWeek } = useCircle();
  const [member, setMember] = useState<Member | null>(null);
  const [editing, setEditing] = useState(false);

  return (
    <div className="scroll-area h-full pb-10">
      <header data-top className="glow relative overflow-hidden pb-3 [container-type:inline-size]">
        <div className="hello-float absolute right-[2cqw] top-[52px] w-[50cqw]"><Spin of="heart" /></div>
        <div className="pointer-events-none relative flex items-start justify-between gap-3 px-4 pt-3 [&_button]:pointer-events-auto">
          <h1 className="display hero min-w-0 break-words !text-ink">{c.name}</h1>
          <div className="flex shrink-0 gap-2">
            {owner && <button type="button" onClick={() => setEditing(true)} aria-label="Circle settings" className="press grid size-11 place-items-center rounded-full bg-white"><Settings2 size={19} /></button>}
            <button type="button" onClick={() => void shareInvite()} aria-label="Invite someone" className="press grid size-11 place-items-center rounded-full bg-white"><UserPlus size={19} /></button>
          </div>
        </div>
        <p className="sr-only">{total} of {members.length * 4} goals done</p>
        <div className="pointer-events-none relative mt-[30cqw] px-3 [&_.hop]:pointer-events-auto"><Big text={`${total}/${members.length * 4}`} /></div>
      </header>

      <GardenCard active={tab === "circle"} />

      <section className="px-4 pt-10" aria-label="Members">
        <h2 className="display title">{total} of {members.length * 4} goals done</h2>
        <p className="caps mt-1">Today</p>
        <ul className="mt-3">
          {[...members].sort((a, b) => Number(b.id === me!.id) - Number(a.id === me!.id)).map((m) => {
            const mine = m.id === me!.id, done = coreDone(entries, m.id, today), run = streak(entries, m.id, today);
            return (
              <li key={m.id} className="border-b border-line py-4 last:border-0">
                <div className="flex items-center gap-3">
                  <Avatar id={m.id} name={m.name} color={m.color} size={64} />
                  <div className="min-w-0 flex-1"><span className="block truncate font-semibold">{mine ? "You" : m.name}</span><span className="block text-sm text-soft">{done === 4 ? "Closed the day" : `${done} of 4 done`}{run > 1 && `, ${run}-day streak`}</span><span aria-hidden className="-ml-1.5 mt-1 flex gap-1">{CORE.map((g) => <GoalCharm key={g} goal={g} done={!!entryOf(entries, m.id, today, g)?.done} className="w-9" />)}</span></div>
                  {!mine && <button type="button" onClick={() => setMember(m)} aria-label={`Cheer ${m.name}`} className="pill press">Cheer</button>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      {members.length === 1 && (
        <div className="glow mx-4 mt-6 rounded-[16px] p-5"><p className="display title !text-ink">It&rsquo;s better with company</p><p className="mb-4 mt-1">Send your invite and they&rsquo;ll show up here as they join.</p><button type="button" className="pill press" onClick={() => void shareInvite()}>Invite someone</button></div>
      )}

      <PhotoWall />

      <Feature charm="star" title={hasLastWeek ? "Last week in review" : "Your week so far"} text="A highlight for everyone" action="Open" onClick={openRecap} />

      <section className="px-4 pt-10" aria-label="Recent cheers">
        <h2 className="display title mb-2">Recent cheers</h2>
        {!cheers.length && <p className="text-soft">No cheers yet. Be the first to send one.</p>}
        <ul>
          {cheers.slice(0, 12).map((x) => {
            const from = members.find((m) => m.id === x.from_user);
            return (
              <li key={x.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                <Avatar id={from?.id} name={from?.name ?? "?"} color={from?.color ?? "olive"} size={48} />
                <div className="min-w-0 flex-1"><p><strong className="font-semibold">{nameOf(x.from_user, true)}</strong> cheered <strong className="font-semibold">{nameOf(x.to_user)}</strong> <span className="text-sm text-soft">{timeAgo(x.created_at)}</span></p>{x.note && <p className="mt-0.5 break-words">{x.note}</p>}</div>
                <span className="pearl-flower grid size-12 shrink-0 place-items-center text-[22px] leading-none">{x.emoji}</span>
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
